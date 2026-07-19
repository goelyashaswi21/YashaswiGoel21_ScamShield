import networkx as nx
from typing import List, Dict, Any, Literal
from fastapi import APIRouter
from pydantic import BaseModel

from backend.intelligence.correlation import get_all_cases
from backend.models.case import Case, RiskLevel

router = APIRouter(prefix="/intelligence/graph", tags=["Graph Intelligence"])

# ─── Schema Definitions ──────────────────────────────────────────────────────

class GraphNode(BaseModel):
    id: str  # e.g., "CASE-DA001" or "phone:+91-9876543210"
    label: str  # Readable name
    type: Literal["case", "phone", "upi_id", "device_fingerprint", "ip_address", "email", "serial_number"]
    risk_score: int
    risk_level: str
    centrality: float  # Normalized degree centrality
    degree: int        # Number of connections
    group_id: int      # Connected component cluster ID

class GraphLink(BaseModel):
    source: str
    target: str
    type: str = "associated"

class GraphResponse(BaseModel):
    nodes: List[GraphNode]
    links: List[GraphLink]
    clusters_count: int
    infrastructures_flagged: List[Dict[str, Any]]

# ─── API Router GET Endpoint ──────────────────────────────────────────────────

@router.get("", response_model=GraphResponse)
def get_fraud_network_graph():
    """
    Constructs a Bipartite Graph of Cases & Identifiers using NetworkX.
    Computes Connected Components (potential fraud rings) and Degree Centrality.
    """
    cases = get_all_cases()
    G = nx.Graph()

    # In bipartite graph construction:
    # Nodes can be:
    # 1. Cases: id = case_id
    # 2. Identifiers: id = "{type}:{value}" (to prevent overlaps)
    
    # Track node attributes & mapped colors
    node_metadata: Dict[str, Dict[str, Any]] = {}
    
    for case in cases:
        # 1. Add Case node
        case_node_id = case.case_id
        G.add_node(case_node_id)
        node_metadata[case_node_id] = {
            "label": case.case_id,
            "type": "case",
            "risk_score": case.risk_score,
            "risk_level": case.risk_level.value
        }

        # 2. Add Link to Identifiers
        for ident in case.linked_identifiers:
            ident_type = ident.type
            ident_val = ident.value.strip().lower()
            ident_node_id = f"{ident_type}:{ident_val}"
            
            G.add_node(ident_node_id)
            
            # If identifier already added, keep/escalate the highest risk_score
            current_meta = node_metadata.get(ident_node_id)
            score = case.risk_score
            level = case.risk_level.value
            if current_meta:
                score = max(current_meta["risk_score"], score)
                # Max level mapping
                level_priority = ["low", "medium", "high", "critical"]
                if level_priority.index(level) < level_priority.index(current_meta["risk_level"]):
                    level = current_meta["risk_level"]

            node_metadata[ident_node_id] = {
                "label": ident.value,  # Display raw case casing
                "type": ident_type,
                "risk_score": score,
                "risk_level": level
            }
            
            # Create Link
            G.add_edge(case_node_id, ident_node_id)

    # Compute graph metrics using networkx
    # 1. Connected Components (natural clusters)
    components = list(nx.connected_components(G))
    clusters_count = len(components)
    
    # Map node to cluster group index
    node_groups: Dict[str, int] = {}
    for group_idx, comp in enumerate(components):
        for node in comp:
            node_groups[node] = group_idx

    # 2. Degree Centrality (infrastructure prominence)
    deg_centrality = nx.degree_centrality(G)
    degrees = dict(G.degree())

    # Build Pydantic Nodes Output
    response_nodes: List[GraphNode] = []
    infrastructures: List[Dict[str, Any]] = []

    for node_id in G.nodes():
        meta = node_metadata[node_id]
        centrality_score = float(deg_centrality.get(node_id, 0.0))
        node_degree = int(degrees.get(node_id, 0))
        node_type = meta["type"]

        response_nodes.append(
            GraphNode(
                id=node_id,
                label=meta["label"],
                type=node_type,
                risk_score=meta["risk_score"],
                risk_level=meta["risk_level"],
                centrality=centrality_score,
                degree=node_degree,
                group_id=node_groups.get(node_id, 0)
            )
        )

        # Flag high-degree structures (connected to multiple cases) as infrastructure threat
        if node_type != "case" and node_degree > 1:
            infrastructures.append({
                "identifier_id": node_id,
                "type": node_type,
                "value": meta["label"],
                "connected_cases_count": node_degree,
                "risk_level": meta["risk_level"],
                "risk_score": meta["risk_score"]
            })

    # Build Links
    response_links: List[GraphLink] = []
    for edge in G.edges():
        response_links.append(
            GraphLink(
                source=edge[0],
                target=edge[1]
            )
        )

    # Sort infrastructure flags descending by connection degree
    infrastructures_flagged = sorted(infrastructures, key=lambda x: x["connected_cases_count"], reverse=True)

    return GraphResponse(
        nodes=response_nodes,
        links=response_links,
        clusters_count=clusters_count,
        infrastructures_flagged=infrastructures_flagged
    )
