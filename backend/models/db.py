from sqlalchemy import create_engine, Column, String, Integer, Float, ForeignKey, Text
from sqlalchemy.orm import declarative_base, relationship, sessionmaker
import datetime
import json
import os
import uuid

Base = declarative_base()

class DBCampaign(Base):
    __tablename__ = 'campaigns'
    
    campaign_id = Column(String, primary_key=True)
    created_at = Column(String)
    updated_at = Column(String)
    title = Column(String)
    description = Column(String)
    
    peak_risk_score = Column(Integer, default=0)
    peak_risk_level = Column(String, default="low")
    severity_score = Column(Float, default=0.0) # NEW!
    
    threat_types_json = Column(Text, default="[]")
    geographic_spread_json = Column(Text, default="[]")
    
    cases = relationship("DBCase", back_populates="campaign")
    
    @property
    def total_cases(self):
        return len(self.cases)
        
    @property
    def threat_types(self):
        return json.loads(self.threat_types_json)
        
    @threat_types.setter
    def threat_types(self, value):
        self.threat_types_json = json.dumps(value)
        
    @property
    def geographic_spread(self):
        return json.loads(self.geographic_spread_json)
        
    @geographic_spread.setter
    def geographic_spread(self, value):
        self.geographic_spread_json = json.dumps(value)


class DBCase(Base):
    __tablename__ = 'cases'
    
    case_id = Column(String, primary_key=True)
    timestamp = Column(String)
    source_module = Column(String)
    raw_input_reference = Column(String)
    risk_score = Column(Integer)
    risk_level = Column(String)
    threat_type = Column(String)
    threat_subtype = Column(String)
    confidence = Column(Float)
    recommended_action = Column(String)
    review_status = Column(String, default="pending")
    reviewer_notes = Column(String, default="")
    
    campaign_id = Column(String, ForeignKey('campaigns.campaign_id'), nullable=True)
    campaign = relationship("DBCampaign", back_populates="cases")
    
    identifiers = relationship("DBLinkedIdentifier", back_populates="case", cascade="all, delete-orphan")
    geolocation = relationship("DBGeoLocation", back_populates="case", uselist=False, cascade="all, delete-orphan")
    red_flags = relationship("DBRedFlagEvidence", back_populates="case", cascade="all, delete-orphan")
    chain_of_custody = relationship("DBChainOfCustodyEntry", back_populates="case", cascade="all, delete-orphan")


class DBLinkedIdentifier(Base):
    __tablename__ = 'linked_identifiers'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    case_id = Column(String, ForeignKey('cases.case_id'))
    type = Column(String)
    value = Column(String)
    normalized_value = Column(String, index=True) # NEW for fuzzy matching!
    
    case = relationship("DBCase", back_populates="identifiers")


class DBGeoLocation(Base):
    __tablename__ = 'geolocations'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    case_id = Column(String, ForeignKey('cases.case_id'))
    latitude = Column(Float)
    longitude = Column(Float)
    city = Column(String)
    state = Column(String)
    country = Column(String, default="IN")
    
    case = relationship("DBCase", back_populates="geolocation")


class DBRedFlagEvidence(Base):
    __tablename__ = 'red_flags'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    case_id = Column(String, ForeignKey('cases.case_id'))
    flag = Column(String)
    excerpt = Column(String)
    severity = Column(String)
    reasoning = Column(String)
    
    case = relationship("DBCase", back_populates="red_flags")


class DBChainOfCustodyEntry(Base):
    __tablename__ = 'chain_of_custody'
    
    id = Column(Integer, primary_key=True, autoincrement=True)
    case_id = Column(String, ForeignKey('cases.case_id'))
    timestamp = Column(String)
    action = Column(String)
    module = Column(String)
    detail = Column(String)
    
    case = relationship("DBCase", back_populates="chain_of_custody")

# ENGINE SETUP
# Prefer the deployment-provided DATABASE_URL, but fall back to a local SQLite file.
DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./scamshield_intel.db")
engine_kwargs = {}
if DATABASE_URL.startswith("sqlite"):
    engine_kwargs["connect_args"] = {"check_same_thread": False}

_engine = create_engine(DATABASE_URL, **engine_kwargs)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=_engine)

def init_db():
    Base.metadata.create_all(bind=_engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
