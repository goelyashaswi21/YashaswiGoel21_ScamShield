# ScamShield Scaling Roadmap
## From Hackathon Prototype to National-Scale Deployment

### Phase 1: Twilio Sandbox → Production (Week 1-4)

| Component | Current (Hackathon) | Production Target |
|-----------|-------------------|-------------------|
| WhatsApp | Twilio Sandbox (5 users) | Meta WhatsApp Business API (verified business) |
| Voice | Twilio trial number | Twilio Production + toll-free 1800 number |
| Auth | Header-based tokens | OAuth2 + NIC SSO integration |
| Database | SQLite file | AWS RDS PostgreSQL (Multi-AZ) |

**WhatsApp Business API Migration:**
1. Apply for Meta Business Verification (2-4 weeks)
2. Submit WhatsApp Business API application via BSP (e.g., Gupshup, Kaleyra — Indian BSPs)
3. Configure message templates for proactive alerts (requires Meta approval)
4. Migrate webhook from Twilio to direct Cloud API
5. Estimated cost: ₹0.50-1.00 per conversation (first 1000/month free)

### Phase 2: Infrastructure Scaling

```
                    ┌─────────────────┐
                    │   CloudFront    │
                    │   (CDN + WAF)   │
                    └────────┬────────┘
                             │
                    ┌────────▼────────┐
                    │   API Gateway   │
                    │  (Rate Limiting) │
                    └────────┬────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
     ┌────────▼──────┐ ┌────▼───────┐ ┌────▼───────┐
     │  FastAPI Pod 1 │ │ FastAPI Pod2│ │FastAPI PodN│
     │  (Classifier)  │ │(Classifier) │ │(Classifier)│
     └────────┬──────┘ └────┬───────┘ └────┬───────┘
              │              │              │
              └──────────────┼──────────────┘
                             │
              ┌──────────────┼──────────────┐
              │              │              │
     ┌────────▼──────┐ ┌────▼───────┐ ┌────▼───────┐
     │  SQS Queue    │ │  Redis     │ │  RDS       │
     │  (Async Jobs) │ │  (Cache)   │ │  (Postgres)│
     └───────────────┘ └────────────┘ └────────────┘
```

**Key Changes:**
- **Horizontal Scaling:** Kubernetes (EKS) with auto-scaling pods for classifier workers
- **Queue-Based Processing:** SQS/RabbitMQ for async WhatsApp + Voice processing (decouple ingestion from classification)
- **Caching:** Redis for frequently-accessed case lookups and dashboard stats
- **Database:** PostgreSQL with read replicas for dashboard queries

### Phase 3: Cost-Per-Check Analysis

| Operation | Cost per Unit | Volume (Daily) | Daily Cost |
|-----------|-------------|----------------|-----------|
| GPT-4o-mini classification | ₹0.15/check | 10,000 | ₹1,500 |
| WhatsApp Business API | ₹0.75/conversation | 5,000 | ₹3,750 |
| Twilio Voice (inbound) | ₹3.00/minute (avg 2 min) | 500 | ₹3,000 |
| CNN Inference (GPU) | ₹0.02/image | 1,000 | ₹20 |
| AWS RDS (db.r6g.large) | ₹750/day | 1 | ₹750 |
| EKS + EC2 (3 pods) | ₹2,000/day | 3 | ₹2,000 |
| **Total** | | | **₹11,020/day** |

**At national scale (100K checks/day):** ~₹85,000/day (~₹25.5L/month)
**Cost per citizen interaction:** ₹0.85 average

### Phase 4: Model Improvement Pipeline

```
Officer Feedback (confirmed/false_positive) 
    → Export to evaluation dataset
    → Monthly re-evaluation of classifier accuracy
    → Quarterly prompt tuning based on failure patterns
    → Continuous CNN retraining as real currency images accumulate
```

### Phase 5: Compliance & Certification
1. **CERT-In Registration** for cybersecurity tool operation
2. **STQC Certification** for government software deployment
3. **Data Localization:** All data stored in Mumbai/Hyderabad AWS regions
4. **Annual DPDPA compliance audit** by empaneled auditor

---
*This roadmap assumes partnership with a state cyber cell or MHA's I4C (Indian Cyber Crime Coordination Centre).*
