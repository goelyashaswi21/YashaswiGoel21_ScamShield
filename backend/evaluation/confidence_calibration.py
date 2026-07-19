"""
Confidence Calibration
======================
Analyzes whether high-confidence predictions are actually more accurate.
"""
import json
from collections import defaultdict

def run_calibration_check(results_path: str = "backend/evaluation/eval_results.json"):
    with open(results_path) as f:
        data = json.load(f)
        
    results = data.get("per_example", [])
    if not results:
        print("No per-example results found.")
        return
        
    # Buckets: High (>= 90), Medium (75-89), Low (< 75)
    # Our heuristic outputs risk_score which we're using as a proxy for confidence for now,
    # or the actual confidence field if using LLM. The heuristic outputs exact scores.
    # We will compute accuracy per score bucket.
    
    buckets = {
        "High (90-100)": {"correct": 0, "total": 0},
        "Medium (75-89)": {"correct": 0, "total": 0},
        "Low (<75)": {"correct": 0, "total": 0}
    }
    
    for r in results:
        # For the heuristic, we might need to add the confidence score in the output.
        # Let's assume we have it. If not, we will need to re-run evaluate first.
        conf = r.get("confidence", 0) 
        
        if conf >= 90:
            b = "High (90-100)"
        elif conf >= 75:
            b = "Medium (75-89)"
        else:
            b = "Low (<75)"
            
        buckets[b]["total"] += 1
        if r["correct"]:
            buckets[b]["correct"] += 1
            
    print("\n" + "="*50)
    print("CONFIDENCE CALIBRATION CHECK")
    print("="*50)
    
    print(f"{'Confidence Bucket':<20} | {'Accuracy':<10} | {'Count'}")
    print("-" * 45)
    
    for name, stats in buckets.items():
        if stats["total"] > 0:
            acc = stats["correct"] / stats["total"]
            print(f"{name:<20} | {acc:>8.1%} | {stats['total']}")
        else:
            print(f"{name:<20} | {'N/A':>9} | 0")
            
    print("="*50 + "\n")
    
if __name__ == "__main__":
    run_calibration_check()
