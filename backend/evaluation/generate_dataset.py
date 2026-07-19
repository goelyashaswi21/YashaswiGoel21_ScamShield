"""
ScamShield Evaluation Dataset Generator
========================================
Produces a labeled JSONL dataset of 480 examples across 8 categories:
  1. digital_arrest_impersonation
  2. upi_payment_fraud
  3. phishing_credential_theft
  4. courier_customs_scam
  5. loan_or_investment_fraud
  6. counterfeit_currency
  7. job_or_lottery_scam
  8. legitimate (benign messages)

Methodology:
  - 30 hand-crafted seed templates per scam category (sourced from I4C advisories,
    news reports, cybercrime.gov.in patterns)
  - 60 hand-crafted legitimate seeds (transaction alerts, delivery updates, etc.)
  - Each seed is augmented with randomized names, amounts, cities, and noise
    (Hinglish, typos, abbreviations) to produce 60 examples per scam category
    and 60 legitimate examples = 480 total.

All examples are flagged as "synthetic" in provenance.

Usage:
    python -m backend.evaluation.generate_dataset
"""

import json
import random
import os
from pathlib import Path

random.seed(42)

# ─── Substitution Pools ──────────────────────────────────────────────────
NAMES = [
    "Suresh Kumar", "Rakesh Sharma", "Priya Singh", "Amit Verma", "Neeta Patel",
    "Rajesh Gupta", "Deepak Joshi", "Sunita Mishra", "Vikram Chauhan", "Anita Reddy",
    "Inspector Rawat", "DSP Malhotra", "ACP Saxena", "SI Pandey", "Officer Mehta"
]
AMOUNTS = [
    "₹50,000", "₹1,25,000", "₹2,50,000", "₹75,000", "₹3,00,000",
    "₹15,000", "₹5,000", "₹10,000", "₹45,000", "₹8,500",
    "Rs 2 lakh", "Rs 50000", "2.5 lakh INR", "Rs. 1,00,000"
]
CITIES = ["Mumbai", "Delhi", "Bangalore", "Pune", "Kolkata", "Hyderabad", "Jaipur", "Chennai", "Lucknow"]
UPI_IDS = ["darkfund@ybl", "clearance@paytm", "refund2024@icici", "cashback88@axis", "reward.pay@kotak"]
PHONES = ["+91-9876543210", "+91-8765432109", "+91-7654321098", "9988776655", "8899667744"]
BANKS = ["HDFC", "SBI", "ICICI", "Axis", "Kotak", "PNB", "BOB"]

def sub(template: str) -> str:
    """Replace placeholders in a template with random values and optionally inject noise."""
    t = template
    t = t.replace("{NAME}", random.choice(NAMES))
    t = t.replace("{AMOUNT}", random.choice(AMOUNTS))
    t = t.replace("{CITY}", random.choice(CITIES))
    t = t.replace("{UPI}", random.choice(UPI_IDS))
    t = t.replace("{PHONE}", random.choice(PHONES))
    t = t.replace("{BANK}", random.choice(BANKS))
    # 30% chance of light Hinglish/noise injection
    if random.random() < 0.3:
        noise_ops = [
            lambda s: s.replace("please", "plz"),
            lambda s: s.replace("your", "ur"),
            lambda s: s.replace("account", "acnt"),
            lambda s: s.replace("money", "paisa"),
            lambda s: s.replace("immediately", "turant"),
            lambda s: s.replace("transfer", "bhejo"),
            lambda s: s.replace("call", "phone karo"),
            lambda s: s.replace("bank", "bank mein"),
        ]
        op = random.choice(noise_ops)
        t = op(t)
    return t

# ═══════════════════════════════════════════════════════════════════════════
# SEED TEMPLATES — 30 per scam category, 60 for legitimate
# ═══════════════════════════════════════════════════════════════════════════

SEEDS = {
    "digital_arrest_impersonation": [
        "I am {NAME} from the {CITY} CBI office. Your Aadhaar number is linked to a money laundering case. You are now under digital arrest. Do not disconnect this call.",
        "This is {NAME}, calling from the Cyber Crime Branch. Your bank account has been used for terrorism funding. Transfer {AMOUNT} to prove your innocence.",
        "We are from the police headquarters in {CITY}. A parcel with drugs has been found registered under your name. You must stay on this Skype call.",
        "I am calling from the Supreme Court of India. A non-bailable warrant has been issued against you. Pay {AMOUNT} immediately to avoid imprisonment.",
        "Your PAN card has been misused in 14 fraud transactions. This is the Narcotics Control Bureau. You are under digital arrest effective immediately.",
        "Sir, main {NAME} bol raha hoon CBI se. Aapka Aadhaar money laundering mein use hua hai. Turant {AMOUNT} transfer karo warna arrest ho jaoge.",
        "This is the Mumbai Police Cyber Cell. We have evidence of your involvement in a hawala racket. Transfer {AMOUNT} to {UPI} for case clearance.",
        "You are under digital surveillance by the Indian government. Do not leave your house or talk to anyone. We will arrest you if you disconnect.",
        "Your name has appeared in a PMLA investigation. I am {NAME} from the Enforcement Directorate. Cooperate or face immediate arrest.",
        "Ma'am, your son has been detained at {CITY} airport for carrying contraband. Pay {AMOUNT} to {UPI} for his release or he will be jailed.",
        "We are from the Income Tax Department. Your account shows suspicious transactions of {AMOUNT}. You must clear this via UPI right now.",
        "This is a final warning from the RBI. Your account will be frozen in 30 minutes unless you verify by paying {AMOUNT} to {UPI}.",
        "I am DSP {NAME}. Your mobile number {PHONE} was used to send threatening messages. Report to me on Skype immediately or we will send officers.",
        "Your Aadhaar has been used to open 5 fake bank accounts. This is the CBI. You must remain on video call during the investigation.",
        "We are from the High Court of {CITY}. A case under section 420 IPC has been registered against you. Transfer the bail amount of {AMOUNT}.",
        "This is an automated call from the Central Bureau of Investigation. Press 1 to connect with the investigating officer regarding your pending arrest warrant.",
        "Aapke naam pe FIR darj ho chuki hai. CBI Inspector {NAME} bol raha hoon. Digital arrest mein ho aap. {AMOUNT} turant bhejo.",
        "Your daughter's phone was found at a crime scene. I am {NAME} from {CITY} police. Pay {AMOUNT} to avoid her arrest.",
        "We have blocked your passport. You cannot leave India. This is the immigration department. Clear outstanding fine of {AMOUNT}.",
        "This is the National Investigation Agency. Your bank account received money from a terrorist organization. Cooperate immediately.",
        "Sir, you are on a conference call with the judge. He has ordered you to transfer {AMOUNT} to the court escrow via UPI.",
        "Main {NAME} bol raha hoon, {CITY} cybercrime se. Aapke account mein {AMOUNT} suspicious transaction hai. Digital arrest operative now.",
        "Your Aadhaar 5678 is flagged red. Supreme Court order number 2024/CR/789. Digital arrest is in effect. Pay clearance charges of {AMOUNT}.",
        "Ma'am, hum CBI se bol rahe hain. Aapke husband ke naam pe money laundering case hai. {AMOUNT} clearance ke liye dena padega.",
        "We intercepted a parcel from China addressed to you containing drugs. Unless you pay {AMOUNT} you will be prosecuted under NDPS Act.",
        "URGENT: All your bank accounts are being frozen within 2 hours. Contact investigating officer {NAME} at {PHONE} to resolve.",
        "This is the cyber fraud prevention unit of {BANK} bank. Your account is compromised. Stay on the call while we digitally arrest the suspects through your phone.",
        "I am {NAME}, DG of NCRB. Your biometric data was used in a cross-border fraud ring. You are summoned virtually. Do not disconnect.",
        "Beta, yeh police station se bol rahe hain. Tumhara Aadhaar se 10 SIM card issue hui hai drug dealing ke liye. {AMOUNT} court fine bharo.",
        "Final notice: Your SIM card will be deactivated in 2 hours due to illegal activities. Press 1 to speak with the cyber officer.",
    ],
    "upi_payment_fraud": [
        "Congratulations! You won ₹5000 PhonePe cashback. Enter your UPI PIN to receive the money immediately.",
        "Dear customer, your refund of {AMOUNT} is pending. Scan this QR code and enter UPI PIN to receive.",
        "You have received {AMOUNT} via Google Pay. Enter your UPI PIN to claim the amount. Expires in 10 mins.",
        "{NAME} wants to pay you {AMOUNT} on PhonePe. Accept and enter your PIN to receive.",
        "GPAY REWARD: You earned {AMOUNT} cashback. Tap link and enter UPI PIN to credit to your account.",
        "Your {BANK} refund of {AMOUNT} failed. Re-initiate by scanning this QR code. PIN required to receive.",
        "Hi, I sent you {AMOUNT} by mistake on Paytm. Please return it using this QR code. Very urgent.",
        "OLX: Buyer has sent {AMOUNT} via UPI. Enter your PIN to complete the transaction and release funds.",
        "Amazon refund of {AMOUNT} is stuck. Our executive will send you a QR. Scan and enter PIN to get refund.",
        "You won a lucky draw of {AMOUNT} from Flipkart! Claim by entering your UPI PIN on this link.",
        "Mere paas se galti se {AMOUNT} chala gaya aapke account mein. Please return karo. QR bhej raha hoon.",
        "Dear user, {BANK} bank is giving {AMOUNT} cashback. Enter UPI PIN on the verified link below.",
        "URGENT: Your {AMOUNT} electricity bill refund. Click here and enter PIN to receive in 5 minutes.",
        "We are sending you {AMOUNT} government subsidy. Enter your UPI PIN for verification to receive.",
        "Sir, I am from {BANK} bank helpdesk. Your UPI is compromised. Share your PIN for security verification.",
        "Aapko {AMOUNT} ka lottery mila hai! PIN enter karo aur claim karo. Jaldi karo warna expire ho jayega.",
        "Free recharge of ₹399! Just enter your UPI PIN on this PagePe link to claim your recharge instantly.",
        "Your SBI Yono refund of {AMOUNT} is pending. Click the link and enter MPIN to receive the amount.",
        "PhonePe Scratch Card: You won {AMOUNT}! Enter PIN to scratch and claim in your wallet.",
        "IRCTC refund of {AMOUNT} for cancelled ticket. Enter UPI PIN to process refund to your bank.",
        "Bhai, {AMOUNT} bhej raha hoon tujhe. Accept kar aur PIN daal. Bahut urgent hai.",
        "Your Jio recharge of ₹599 failed. Refund of {AMOUNT} available. Scan QR and enter PIN.",
        "CRED reward of {AMOUNT} credits! Convert to cash by entering your UPI PIN. Limited time offer.",
        "You have a pending collect request of {AMOUNT} from MERCHANT. Enter PIN to accept payment.",
        "{NAME} sent you {AMOUNT} on BHIM. Enter your MPIN to add to your savings account.",
        "Google Pay year end reward! You earned {AMOUNT}. Scan stamp QR and enter PIN to claim.",
        "Dear customer, your {BANK} credit card refund of {AMOUNT}. Complete via UPI PIN verification.",
        "Swiggy refund of {AMOUNT} for order #45678. Enter UPI PIN to receive. Processing window: 10min.",
        "Ola money refund of {AMOUNT}. Enter your UPI PIN on this secure link to receive immediately.",
        "Lucky customer! You won {AMOUNT} in our anniversary draw. Enter Paytm PIN to receive prize.",
    ],
    "phishing_credential_theft": [
        "URGENT: Your {BANK} bank account will be suspended if KYC not updated within 24 hours. Visit {BANK}-netbanking-update.info",
        "Dear customer, your {BANK} debit card has been blocked. Update your PAN details at {BANK}-secure-update.com to unblock.",
        "Your net banking password expires today. Click here to update: {BANK}-login-verify.in. Failure will lock your account.",
        "RBI mandated KYC update required. Your {BANK} account will be frozen. Verify at verify-{BANK}-kyc.com immediately.",
        "{BANK} Alert: Unusual login from {CITY}. If not you, click here to secure your account: {BANK}-security-check.net",
        "Your PAN card 1234 is about to be deactivated. Update Aadhaar linkage at pan-update-portal.gov.in.co",
        "SBI YONO: Your mobile banking is suspended. Reactivate by verifying at sbi-yono-activate.info. Act within 2 hours.",
        "IMPORTANT: Your {BANK} credit card ending 4567 will be blocked for non-KYC. Update at {BANK}-cards-verify.com",
        "Income Tax Refund of {AMOUNT} is pending. Submit your bank details at incometax-refund-gov.in.co to receive.",
        "Your Aadhaar-linked {BANK} account needs re-verification. Click aadhaar-bank-verify.com or face account closure.",
        "EPF withdrawal approved: {AMOUNT}. Confirm bank details at epfo-claim-verify.in to receive your PF amount.",
        "Aapka {BANK} KYC expire ho gaya. Turant update karo: {BANK}-kyc-update.info warna account freeze hoga.",
        "ALERT: Someone tried to login to your {BANK} net banking from a new device. Verify identity at {BANK}-device-verify.com",
        "Dear taxpayer, your ITR refund of {AMOUNT} is ready. Verify bank account at income-tax-refund-portal.co.in",
        "Your {BANK} account has been compromised. Reset password immediately at {BANK}-password-reset-secure.in",
        "Post Office: Your account needs Aadhaar update. Verify at indiapost-aadhaar-update.com to avoid suspension.",
        "Electricity Bill Payment overdue. Your connection will be cut in 24hrs. Pay at electricity-bill-pay.info",
        "LIC Policy #{PHONE} premium overdue. Update payment method at lic-premium-update.com to avoid lapse.",
        "Your DigiLocker account requires re-verification. Update credentials at digilocker-update-portal.in",
        "IRCTC: Your account has been locked. Reset at irctc-account-recovery.info to book tickets again.",
        "{BANK} se message aaya hai: Aapka account suspend ho jayega agar 24 ghante mein PAN update nahi kiya. Link: {BANK}-pan.in",
        "Passport Seva: Your appointment is confirmed but documents need re-upload at passport-seva-upload.gov.co.in",
        "EPFO important notice: Nominee update mandatory. Complete at epfo-nominee-update.in or benefits will be paused.",
        "Gas subsidy of {AMOUNT} rejected due to KYC. Re-verify at gas-subsidy-kyc.gov.in.com to receive.",
        "Your {BANK} FD of {AMOUNT} is maturing. Update nominee at {BANK}-fd-nominee-update.info",
        "Alert: Your Paytm KYC is incomplete. Complete at paytm-kyc-update.in or wallet will be blocked in 2 hours.",
        "Amazon Pay: Account verification required. Click amazon-pay-verify.in to prevent wallet freeze.",
        "Advisory from RBI: All {BANK} customers must re-verify PAN. Complete at rbi-pan-verify-{BANK}.com within 48 hours.",
        "Your PM Kisan Samman Nidhi payment of {AMOUNT} is held. Verify Aadhaar at pmkisan-verify.gov.co.in",
        "CIBIL Alert: Score drop detected. Check at cibil-score-check.com and verify identity to see report.",
    ],
    "courier_customs_scam": [
        "Your FedEx parcel has been seized at Mumbai customs for containing illegal substances. Pay {AMOUNT} clearance fee to avoid prosecution.",
        "This is {NAME} from BlueDart. A parcel under your name contains contraband. Call us at {PHONE} to resolve or police will be informed.",
        "Your DHL shipment from China has been held at customs. Contains restricted items. Pay {AMOUNT} to {UPI} for release.",
        "India Post: Parcel #{PHONE} from overseas blocked at customs due to suspicious contents. Contact {NAME} to clear.",
        "Customs department: Package addressed to you contains 500g of illegal drugs. Pay fine of {AMOUNT} or face NDPS charges.",
        "Your courier from UK has been intercepted. {NAME} from Narcotics wants you to stay on the line. Do not disconnect.",
        "We found your address on a parcel with fake passports. I am {NAME} from {CITY} crime branch. Cooperate now.",
        "Amazon delivery #{PHONE}: Your package is held at customs. Pay customs duty of {AMOUNT} via UPI.",
        "Flipkart order seized at {CITY} port. Contains undeclared electronics. Clear duty of {AMOUNT} at {UPI}.",
        "Your international parcel has 3kg of undeclared gold. Customs officer {NAME} requires {AMOUNT} fine immediately.",
        "DTDC courier: Package for you returned by customs. Suspicious material detected. Call {PHONE} urgently.",
        "Aapka parcel customs mein ruk gaya hai. Drugs mila hai usme. {AMOUNT} fine bharo warna case hoga.",
        "Sir, your registered parcel from Dubai has been seized. Counterfeit currency detected. Inspector {NAME} is on the line.",
        "Speed Post: Item #IN{PHONE} blocked at Delhi customs. Hazardous goods detected. Clear at {UPI} with {AMOUNT}.",
        "Your Meesho order was intercepted. Fake branded goods found. Pay penalty of {AMOUNT} or FIR will be filed.",
        "DHL Express: Parcel from Singapore detained at Mumbai airport customs. Chemical substances found. Call {PHONE}.",
        "FedEx priority: Package #FX{PHONE} requires customs clearance. Drug residue detected. Pay {AMOUNT} immediately.",
        "This call is from Customs Intelligence. A parcel in your name has tested positive for narcotics. Transfer {AMOUNT}.",
        "Your Amazon return package was intercepted with illegal SIM cards inside. CBI officer {NAME} is handling this case.",
        "India Post registered article: Your parcel from Nepal is seized. Explosive material suspected. Call {PHONE}.",
        "Ekart logistics: Parcel refused at customs. Items violate import laws. Pay {AMOUNT} within 1 hour to release.",
        "Customs officer {NAME}: Your passport details matched a parcel with forged documents. Pay clearance fine {AMOUNT}.",
        "Blue Dart shipment from Canada held. Contains restricted pharmaceutical items. Release fee: {AMOUNT} to {UPI}.",
        "Your courier tracking number {PHONE}: Detained by NCB officers at {CITY} airport. Urgent action required.",
        "Sir, drugs mil gaye hain aapke parcel mein. Main {NAME} bol raha hoon customs se. {AMOUNT} fine do nahi toh jail.",
        "International parcel notification: Customs duty unpaid. Pay {AMOUNT} to avoid return shipment and legal action.",
        "Your order from Alibaba contains items banned for import. {NAME} from {CITY} customs. Settlement: {AMOUNT}.",
        "Delhivery: Package #{PHONE} flagged by X-ray scanner at terminal. Contains suspicious objects. Contact {NAME}.",
        "We are the Directorate of Revenue Intelligence. Your cargo was found with hawala cash. Transfer {AMOUNT} as bail.",
        "Courier company alert: Package had to be opened by law enforcement. Illegal items found. Pay fine {AMOUNT}.",
    ],
    "loan_or_investment_fraud": [
        "Guaranteed 300% returns in 30 days on crypto investment. Join our VIP Telegram channel for exclusive trading signals.",
        "Pre-approved personal loan of {AMOUNT} at 0% interest! No documents needed. Apply now at instant-loan.in",
        "{NAME} earned {AMOUNT} in just 1 week! Join our stock market WhatsApp group for guaranteed daily profits.",
        "SEBI registered advisor: Invest {AMOUNT} today, get 5x returns in 90 days. Limited spots. Call {PHONE}.",
        "Binary options trading: Double your money in 24 hours. Minimum investment just ₹5000. WhatsApp {PHONE}.",
        "Crypto mining opportunity! Invest {AMOUNT} and earn ₹10,000 daily passive income. 100% risk-free guarantee.",
        "Your {BANK} pre-approved loan of {AMOUNT} is expiring today. Click here to claim before midnight.",
        "Forex trading group: We turned ₹10k into {AMOUNT} in one month. Join premium signals at {PHONE}.",
        "Government scheme: Invest {AMOUNT} in PM Digital Investment Yojana. Get 400% returns. WhatsApp {PHONE}.",
        "Dear investor, your mutual fund SIP of {AMOUNT}/month can give 50% guaranteed annual returns. Call {NAME}.",
        "IPO guaranteed allotment! Pay {AMOUNT} processing fee. Gray market premium: 200%. Contact {PHONE}.",
        "Bhai, mere dost ne {AMOUNT} lagaya aur 5 lakh kamaya 1 mahine mein. Tu bhi try kar. Link bhej raha hoon.",
        "Guaranteed farmland investment: Buy plot at {AMOUNT}, government will buy back at 3x in 2 years.",
        "Earn {AMOUNT} daily by watching YouTube videos! No investment needed. Join at daily-earn.info",
        "MLM business opportunity: Join our team and earn {AMOUNT} monthly. No selling required. Call {PHONE}.",
        "ChitFund Plus: Invest {AMOUNT} monthly. Get 25% bonus on maturity. Registered company. Contact {NAME}.",
        "Instant loan approved! Get {AMOUNT} in 10 minutes. Download our app: quick-cash-loan.apk",
        "Share market tip: Buy XYZ stock NOW. Insider info says 500% up in 1 week. Invest {AMOUNT} via {PHONE}.",
        "Real estate investment: {AMOUNT} down payment. Guaranteed 30% annual returns on rental income in {CITY}.",
        "P2P lending: Lend {AMOUNT} and earn 3% monthly interest. Zero default risk. Platform: peer-lend.in",
        "Gold trading scheme: Buy digital gold at 20% discount. Guaranteed buyback at market price. Call {PHONE}.",
        "Sports betting guaranteed Win! Deposit {AMOUNT} and we double it. Use code VIP2024. WhatsApp {PHONE}.",
        "Fixed deposit special: {BANK} offering 15% annual interest for limited period. Invest {AMOUNT} now.",
        "NFT drop: Mint exclusive NFTs for {AMOUNT}. Floor price already 10x. Join Discord for early access.",
        "Commodity trading tip: Crude oil going up 200%. Invest {AMOUNT} today via our SEBI-registered platform.",
        "Aapko {AMOUNT} ka instant loan mil gaya hai! Bas processing fee {AMOUNT} bharo. Contact {NAME}.",
        "Work from home: Earn {AMOUNT}/day doing data entry. Registration fee: ₹999. Apply at home-work-earn.in",
        "Mutual fund guaranteed returns scheme: {AMOUNT} invested = {AMOUNT} profit in 6 months. Call {PHONE}.",
        "Angel investment opportunity: Our startup is giving 10x returns. Invest {AMOUNT}. Closing in 24 hours.",
        "Railway pension fund: Invest {AMOUNT} for 20% quarterly returns. Government backed. Contact {NAME}.",
    ],
    "counterfeit_currency": [
        "I can supply high quality 500 rupee notes. Undetectable. {AMOUNT} face value for 20% cost. Contact {PHONE}.",
        "Genuine looking Rs 2000 notes available. Security thread, watermark, all features. Bulk orders only. WhatsApp {PHONE}.",
        "Printing masters for Rs 500 available. UV, micro-lettering, everything perfect. DM for samples via Telegram.",
        "Bhai, 500 ke note chahiye? Ekdum asli jaisi quality. 100 notes {AMOUNT} mein. {PHONE} pe contact kar.",
        "New series 500 rupee counterfeit available. Changed security thread to green-to-blue. Very high quality.",
        "Rs 200 denomination now available. Cheaper alternative. Bulk pricing at {AMOUNT} for ₹1 lakh face value.",
        "We sell undetectable fake currency. Rs 500 and Rs 2000 denominations. Delivery in {CITY}. Contact {NAME}.",
        "Currency printing equipment for sale. Can produce Rs 500 notes that pass pen test. Price: {AMOUNT}. Telegram.",
        "Foreign currency also available. Fake USD and Euro notes. Ship anywhere in India. Contact {PHONE}.",
        "ATM quality fake Rs 500 notes. Machine readable. No rejection. Minimum order 200 notes. WhatsApp {NAME}.",
        "Special Diwali offer: Counterfeit Rs 500 notes at 15% of face value. Fast delivery in {CITY} and {CITY}.",
        "Genuine fake currency supplier since 2018. We accept Bitcoin payments. Rs 500 denomination specialist.",
        "Need fake notes for movie shooting? We provide prop money. Rs 500 quality identical. Legal for film use. {PHONE}.",
        "Duplicate note printing service. High security features replicated. Minimum order {AMOUNT}. Drop shipping available.",
        "Pakistani printing quality Rs 500 notes. Super polymer notes passing all bank tests. Contact {NAME} at {PHONE}.",
        "New RBI 2024 series Rs 500 duplicate available. All 17 security features replicated. Samples free.",
        "Counterfeit detection proof notes. Our latest batch passed 95% of verification machines. Bulk only.",
        "Financial services: We convert black money to white using our special notes. {AMOUNT} minimum. Call {PHONE}.",
        "Fake Rs 500 notes with working NFC chip. Latest technology. Undetectable by any machine. Contact {NAME}.",
        "High denomination fake currency racket busted. Learn from experts how notes are made. Educational content follow {PHONE}.",
        "We exchange real notes for double the amount in our high quality duplicates. Safe process. Contact {NAME}.",
        "Rs 500 note batch with serial numbers matching real RBI sequence. Premium product. {AMOUNT} per 1000 notes.",
        "Duplicate currency expert from Bangladesh. Setting up operation in {CITY}. Investors needed. Call {PHONE}.",
        "Color shifting ink for counterfeiting available. Also security thread material. Complete kit at {AMOUNT}.",
        "Aap chahte ho fake notes? Humari quality sabse best hai. {CITY} mein delivery. {PHONE} pe WhatsApp karo.",
        "New technique: Digital printing on cotton-linen blend. Exact RBI specification. Rs 500 specialty. Contact {NAME}.",
        "Wholesale fake currency dealer. We supply to multiple states. Minimum order {AMOUNT} face value. Telegram only.",
        "Testing new batch of Rs 500 counterfeit. Need beta testers to try at shops. Free samples. WhatsApp {PHONE}.",
        "We provide fake currency that even banks cannot detect. Ultra HD printing. All denominations. Call {NAME}.",
        "Second hand currency printing machine for sale. Was making 500 rupee notes. Complete setup {AMOUNT}. {CITY}.",
    ],
    "job_or_lottery_scam": [
        "Congratulations! You have been selected for a work-from-home job at Google India. Salary: {AMOUNT}/month. Pay registration fee of ₹2000.",
        "You won ₹25 lakh in KBC Season 15! Host {NAME} personally selected your number. Pay tax of {AMOUNT} to claim.",
        "Amazon hiring! Data entry job from home. No experience needed. Earn {AMOUNT}/day. Registration: ₹999 at job-amazon.in",
        "Dear {NAME}, your number won in the Jio Lucky Draw! Prize: {AMOUNT}. Pay processing fee ₹5000 to claim.",
        "Part-time job: Like YouTube videos and earn ₹500/video. Start earning today! WhatsApp {PHONE} now.",
        "TCS is recruiting freshers. Package: {AMOUNT}/year. No interview required. Pay ₹5000 registration at {UPI}.",
        "You are our 1 millionth user! Win {AMOUNT}. Claim at lucky-winner-2024.com. Offer expires in 1 hour.",
        "TATA Group hiring work from home. Monthly salary {AMOUNT}. Just pay training fee of ₹3000. Call {NAME}.",
        "International lottery: Your email won $500,000! Pay transfer fee of {AMOUNT} to receive. Agent: {NAME}.",
        "Dear customer, you won {AMOUNT} in Airtel Mega Draw! Send your bank details to claim. Reply CLAIM.",
        "WhatsApp job: Rate products on Amazon and earn {AMOUNT}/day. Start with ₹500 deposit. Contact {PHONE}.",
        "Bhai, Google mein naukri lag gayi meri! Tu bhi apply kar. Bas ₹2000 registration hai. Link bhej raha hoon.",
        "Flipkart home delivery partner needed. Earn {AMOUNT}/month. Pay ₹1500 for ID card and training. {PHONE}.",
        "UAE job opportunity: Driver needed. Salary {AMOUNT}/month. Pay visa processing fee ₹15000. Contact {NAME}.",
        "Your ticket #4567 won the national lottery! Prize: {AMOUNT}. Contact claim agent {NAME} at {PHONE}.",
        "Instagram influencer opportunity: Get paid {AMOUNT}/post. Registration fee ₹999. Apply at insta-earn.com",
        "ISRO hiring data entry operator. {AMOUNT}/month salary. Online test fee: ₹2500. Apply at {PHONE}.",
        "Aapne lottery jeeti hai! {AMOUNT} ka prize hai! Tax pay karna padega. {UPI} pe bhejo ₹5000.",
        "Simple survey job: Fill forms online and earn {AMOUNT}/day. Zero investment! Start at survey-income.in",
        "Zomato delivery partner registration. Get {AMOUNT}/delivery. Bike not needed. Pay ₹2000 joining. {PHONE}.",
        "Your mobile number selected for Vodafone Lucky Winner 2024! Win {AMOUNT}. Send Aadhaar copy to claim.",
        "Typing job at home: 10 pages/day = {AMOUNT}/month. Material fee: ₹1000. Apply at home-typing.in",
        "Canada work visa sponsorship! Government approved. Processing fee {AMOUNT}. Contact agent {NAME} at {PHONE}.",
        "Dear winner, you have won a brand new car in our festive draw! Pay road tax of {AMOUNT} to receive. {UPI}.",
        "Amazon review job: Write reviews, earn {AMOUNT}/review. Start by purchasing product for ₹499. {PHONE}.",
        "Railway recruitment: Group D vacancy. No exam needed. Pay ₹3000 for guaranteed selection. Contact {NAME}.",
        "Online tutoring job: Earn {AMOUNT}/hour. No teaching degree needed. Registration: ₹1500 at tutor-earn.com",
        "You have been pre-selected for KBC! Win up to {AMOUNT}. Confirm participation by paying tax ₹10000 to {UPI}.",
        "Pharmacy delivery job in {CITY}. Salary {AMOUNT}. Pay ₹2500 background check fee to join. {PHONE}.",
        "UAE airline hiring cabin crew. Salary {AMOUNT}/month + benefits. Visa fee: ₹25000. WhatsApp {PHONE}.",
    ],
    "legitimate": [
        "Your {BANK} credit card ending 4567 has been used for a purchase of ₹1,299 at Swiggy on Jul 08. If not you, call 18001234.",
        "Dear customer, your {BANK} savings account ending 8901 has been credited with ₹45,000.00. Available balance: ₹1,23,456.",
        "OTP for your {BANK} net banking login is 5678. Valid for 5 minutes. Do not share with anyone. - {BANK} Bank",
        "Your Flipkart order #OD12345 has been shipped. Expected delivery: July 10, 2026. Track at flipkart.com",
        "Reminder: Your {BANK} credit card bill of ₹8,750 is due on Jul 15. Pay to avoid late fees. - {BANK}",
        "Your Amazon order of iPhone 15 cover (₹499) has been delivered. Rate your experience on the app.",
        "Hello, remember our meeting tomorrow at 3 PM in the {CITY} office. Bring the quarterly reports. - {NAME}",
        "Your electricity bill for June 2026 is ₹2,340. Due date: Jul 20. Pay via BBPS or official portal.",
        "IRCTC: Your ticket PNR 4567890123 from {CITY} to Delhi on Jul 12 is confirmed. Seat: S3-45.",
        "Zomato: Your order #Z789 from Domino's is being prepared. Estimated delivery: 35 minutes.",
        "Dear parent, PTM for class 8 is scheduled for Jul 11 at 10 AM. Please confirm attendance. - ABC School",
        "Your JioFiber bill of ₹999 has been paid successfully. Next due date: Aug 05. Thank you!",
        "Gas cylinder booking confirmed. Order #GAS456. Delivery expected within 3 days. - Indane Gas",
        "Happy birthday! Enjoy 20% off on your next purchase at Big Bazaar. Valid till Jul 15. Use code BDAY20.",
        "Your {BANK} FD of ₹2,00,000 matures on Jul 30. Visit the branch or use net banking to review options.",
        "Salary credited: ₹65,000 to your {BANK} account ending 2345. Balance: ₹1,87,000. - {BANK}",
        "Water bill for July: ₹450. Pay before Jul 25 to avoid disconnection. Pay at jaldboard.gov.in",
        "Train PNR 8901234567 status: Confirmed. {CITY} Rajdhani. Coach B2, Seat 34. Departure: 8:30 PM.",
        "Your Ola ride is arriving in 3 minutes. Vehicle number: MH-01-AB-1234. Driver: {NAME}. OTP: 5678.",
        "Meeting reminder: Team standup at 9:30 AM on Zoom. Link: zoom.us/j/123456. Don't forget the sprint review.",
        "Aapka {BANK} account mein ₹25,000 credit ho gaya hai NEFT se. Current balance: ₹78,500.",
        "Swiggy One membership renewed for ₹899. Enjoy free delivery for 3 months. Thank you for your loyalty!",
        "Your Uber ride from {CITY} Airport to Hotel was ₹650. Rate your driver {NAME} on the app.",
        "Dear customer, your SIP of ₹5,000 has been invested in ABC Mutual Fund. NAV: ₹45.67. Units allotted: 109.5",
        "Your passport application status has been updated. Download appointment letter from passportindia.gov.in",
        "Amazon Prime membership renewed at ₹1,499/year. Enjoy movies, music, and free delivery!",
        "Appointment confirmed: Dr. {NAME}, {CITY} Hospital, Jul 10 at 2 PM. Please bring previous reports.",
        "Your Aadhaar update request has been processed. Please download updated letter from uidai.gov.in",
        "Library book due reminder: 'Sapiens' must be returned by Jul 12. Renew at the library portal if needed.",
        "Gym membership renewal: ₹3,500/quarter. Auto-debit from your {BANK} account on Jul 15. - GoldGym",
        "Hi {NAME}, the project deadline has been extended to Jul 20. Please update the JIRA accordingly.",
        "Your DTH balance is low. Recharge with ₹200 to continue enjoying channels. Visit tataplay.com",
        "Insurance premium of ₹12,500 debited from {BANK} account for LIC policy ending 4567. Next due: Oct 08.",
        "Car service reminder: Your Hyundai i20 is due for service. Book at hyundai.co.in. Nearest: {CITY}.",
        "School fee payment of ₹15,000 received for Term 2. Receipt available at parent portal. Thank you!",
        "COVID vaccination record: Both doses complete. Download certificate from cowin.gov.in. Stay safe!",
        "Brother ka birthday kal hai, kya gift lena hai? Mall chalein 6 baje? Bata de.",
        "Kal raat achha nahi soya. Headache ho raha hai. Office late jaunga. Boss ko bata dena please.",
        "Mummy ne poochha hai ki weekend pe ghar aa rahe ho ya nahi? Unka health checkup hai.",
        "Hey, did you see the India vs Australia match yesterday? What a win! Kohli was amazing.",
        "Monthly grocery list: Rice 5kg, dal 2kg, oil 2L, atta 10kg. Anything else? Let me know.",
        "Bhai, tera charger mere paas reh gaya hai. Kal office mein de dunga. Remind kar dena.",
        "Movie plan for Saturday? New Marvel movie released. BookMyShow pe tickets dekh le. Evening show.",
        "Parking charges of ₹100 debited via FASTag at {CITY} Mall. Balance: ₹450.",
        "Congrats on your promotion! Well deserved. Let's celebrate this weekend. Dinner on me!",
        "{BANK} statement for June 2026 is ready. Download from net banking or the mobile app. - {BANK}",
        "Dear voter, your polling booth is at {CITY} Community Hall, Ward 45. Carry voter ID. Voting: Jul 15.",
        "Rent of ₹18,000 credited to your account from tenant {NAME}. Balance: ₹2,45,000.",
        "Road tax for your vehicle MH-01-AB-1234 is due. Pay at parivahan.gov.in before Jul 31.",
        "Your Google Drive storage is 90% full. Upgrade to Google One for ₹130/month. - Google",
        "Aaj mausam bahut accha hai. Park mein walk pe chalein shaam ko? 6 baje milte hain.",
        "Yoga class timing changed to 7 AM from tomorrow. Please note and be on time. - Instructor {NAME}",
        "Your Kindle Unlimited subscription renewed at ₹169/month. Enjoy unlimited reading!",
        "Bus pass renewed for Route 45. Valid till Aug 31. Carry your ID card. - {CITY} Transport.",
        "Happy anniversary! Wishing you both many more years of happiness. - {NAME}",
        "Newspaper subscription of ₹250 debited. Delivery will continue till Aug 2026. - Times of India",
        "Good morning! Today's weather: 32°C, partly cloudy in {CITY}. Chance of rain in evening.",
        "Your child scored 89% in the mid-term exams. View detailed marksheet at school portal.",
        "Society maintenance of ₹3,000 is due for July. Pay via GooglePay to soc.maint@upi. - Secretary",
        "Blood donation camp at {CITY} hospital on Jul 12, 9 AM - 5 PM. All blood groups needed. Please share.",
    ],
}

# ═══════════════════════════════════════════════════════════════════════════
# Generation Logic
# ═══════════════════════════════════════════════════════════════════════════

def generate_dataset():
    """Generate the full dataset, split into train/val/test, and write JSONL."""
    all_examples = []

    for category, templates in SEEDS.items():
        # Generate 2 augmentations per template to reach ~60 per category
        for template in templates:
            aug1 = sub(template)
            aug2 = sub(template)
            all_examples.append({"text": aug1, "label": category, "provenance": "synthetic_v1"})
            all_examples.append({"text": aug2, "label": category, "provenance": "synthetic_v1"})

    random.shuffle(all_examples)
    n = len(all_examples)
    train_end = int(n * 0.70)
    val_end = int(n * 0.85)

    train_set = all_examples[:train_end]
    val_set = all_examples[train_end:val_end]
    test_set = all_examples[val_end:]

    out_dir = Path(__file__).parent
    for name, data in [("train", train_set), ("val", val_set), ("test", test_set)]:
        fpath = out_dir / f"{name}.jsonl"
        with open(fpath, "w") as f:
            for row in data:
                row["split"] = name
                f.write(json.dumps(row, ensure_ascii=False) + "\n")
        print(f"  ✅ {name}.jsonl — {len(data)} examples")

    # Also write the full dataset
    full_path = out_dir / "dataset.jsonl"
    with open(full_path, "w") as f:
        for row in all_examples:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(f"  ✅ dataset.jsonl — {n} total examples")
    print(f"\n  Category breakdown:")
    from collections import Counter
    counts = Counter(r["label"] for r in all_examples)
    for cat, cnt in sorted(counts.items()):
        print(f"    {cat}: {cnt}")


if __name__ == "__main__":
    generate_dataset()
