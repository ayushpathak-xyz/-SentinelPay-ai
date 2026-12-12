"""Realistic transaction payload generator for SentinelPay AI demo scenarios."""

from __future__ import annotations

import random
import uuid
from datetime import datetime, timezone

from schemas import TransactionInput

INDIAN_CITIES = [
    "Bengaluru, IN",
    "Mumbai, IN",
    "New Delhi, IN",
    "Hyderabad, IN",
    "Pune, IN",
    "Bhopal, IN",
    "Chennai, IN",
    "Ahmedabad, IN",
]

NORMAL_MERCHANTS = [
    ("Swiggy Instamart", "UPI", 0.06),
    ("Zomato Pay", "UPI", 0.08),
    ("DMart Ready", "Debit Card", 0.05),
    ("BigBasket", "UPI", 0.07),
    ("Airtel Payments", "UPI", 0.04),
    ("BookMyShow", "Credit Card", 0.11),
    ("Uber India", "UPI", 0.09),
    ("Apollo Pharmacy", "UPI", 0.04),
]

TRAVEL_ROUTES = [
    ("Bhopal, IN", "Mumbai, IN", 776.4),
    ("New Delhi, IN", "Bengaluru, IN", 1740.2),
    ("Pune, IN", "Kolkata, IN", 1575.8),
    ("Ahmedabad, IN", "Chennai, IN", 1372.5),
]

HIGH_RISK_DOMESTIC_MERCHANTS = [
    ("Apex Electronics Hub", "Credit Card", 0.78),
    ("GoldBullion Vault IN", "NetBanking", 0.84),
    ("Metro Luxury Watches", "Credit Card", 0.75),
]

CARD_TESTING_MERCHANTS = [
    ("QuickTopup Digital", "Credit Card", 0.82),
    ("StreamPass Trial Gate", "Debit Card", 0.79),
    ("CloudVoucher Global", "Credit Card", 0.86),
    ("AppStore MicroPay", "Credit Card", 0.74),
]

INTERNATIONAL_ATO_MERCHANTS = [
    ("CryptoVault Exchange SG", "Credit Card", 0.92, "Singapore, SG"),
    ("Nordic Luxury Gadgets", "Credit Card", 0.87, "Stockholm, SE"),
    ("Emirates DutyFree Online", "NetBanking", 0.81, "Dubai, AE"),
    ("London Bespoke Tech", "Credit Card", 0.89, "London, UK"),
]


CUSTOMER_PERSONAS = [
    ("USR-4821", "Aarav Sharma"),
    ("USR-7104", "Priya Nair"),
    ("USR-2930", "Rohan Mehta"),
    ("USR-6158", "Ananya Iyer"),
    ("USR-3492", "Kabir Verma"),
    ("USR-8275", "Sneha Kulkarni"),
    ("USR-5049", "Vikram Joshi"),
    ("USR-9183", "Meera Reddy"),
]


def _make_tx_id() -> str:
    return f"TXN-{uuid.uuid4().hex[:8].upper()}"


def _pick_customer() -> tuple[str, str]:
    return random.choice(CUSTOMER_PERSONAS)


def build_simulated_transaction(scenario: str) -> TransactionInput:
    """Generate a realistic TransactionInput for one of the 4 supported scenarios."""
    scenario_key = scenario.lower().strip()
    now_iso = datetime.now(timezone.utc).isoformat()
    local_hour = datetime.now().hour
    user_id, customer_name = _pick_customer()

    if scenario_key == "normal":
        merchant, channel, m_risk = random.choice(NORMAL_MERCHANTS)
        city = random.choice(INDIAN_CITIES)
        return TransactionInput(
            transaction_id=_make_tx_id(),
            user_id=user_id,
            customer_name=customer_name,
            location=city,
            previous_location=city,
            merchant=merchant,
            payment_method=channel,
            scenario_tag="normal",
            timestamp=now_iso,
            amount=round(random.uniform(140.0, 3400.0), 2),
            hour_of_day=max(8, min(22, local_hour if 7 <= local_hour <= 22 else random.randint(9, 21))),
            tx_count_last_10min=random.choices([0, 1], weights=[0.7, 0.3])[0],
            distance_from_last_tx_km=round(random.uniform(0.4, 14.5), 2),
            amount_ratio_to_user_avg=round(random.uniform(0.55, 1.45), 2),
            is_new_device=0,
            is_international=0,
            merchant_risk_score=round(m_risk + random.uniform(-0.02, 0.04), 3),
        )

    if scenario_key == "impossible_travel":
        prev_city, curr_city, distance_km = random.choice(TRAVEL_ROUTES)
        merchant, channel, m_risk = random.choice(HIGH_RISK_DOMESTIC_MERCHANTS)
        return TransactionInput(
            transaction_id=_make_tx_id(),
            user_id=user_id,
            customer_name=customer_name,
            location=curr_city,
            previous_location=prev_city,
            merchant=merchant,
            payment_method=channel,
            scenario_tag="impossible_travel",
            timestamp=now_iso,
            amount=round(random.uniform(48500.0, 128000.0), 2),
            hour_of_day=random.choice([1, 2, 3, 23, local_hour]),
            tx_count_last_10min=random.randint(2, 3),
            distance_from_last_tx_km=round(distance_km + random.uniform(-12.0, 25.0), 2),
            amount_ratio_to_user_avg=round(random.uniform(5.2, 8.8), 2),
            is_new_device=1,
            is_international=0,
            merchant_risk_score=round(m_risk + random.uniform(-0.03, 0.06), 3),
        )

    if scenario_key == "card_testing":
        merchant, channel, m_risk = random.choice(CARD_TESTING_MERCHANTS)
        city = random.choice(INDIAN_CITIES)
        return TransactionInput(
            transaction_id=_make_tx_id(),
            user_id=user_id,
            customer_name=customer_name,
            location=city,
            previous_location=random.choice(INDIAN_CITIES),
            merchant=merchant,
            payment_method=channel,
            scenario_tag="card_testing",
            timestamp=now_iso,
            amount=round(random.uniform(12.0, 99.0), 2),
            hour_of_day=random.randint(0, 5),
            tx_count_last_10min=random.randint(6, 12),
            distance_from_last_tx_km=round(random.uniform(45.0, 320.0), 2),
            amount_ratio_to_user_avg=round(random.uniform(0.03, 0.14), 3),
            is_new_device=1,
            is_international=random.choice([0, 1]),
            merchant_risk_score=round(m_risk + random.uniform(-0.02, 0.07), 3),
        )

    if scenario_key == "account_takeover":
        merchant, channel, m_risk, foreign_city = random.choice(INTERNATIONAL_ATO_MERCHANTS)
        prev_city = random.choice(INDIAN_CITIES)
        return TransactionInput(
            transaction_id=_make_tx_id(),
            user_id=user_id,
            customer_name=customer_name,
            location=foreign_city,
            previous_location=prev_city,
            merchant=merchant,
            payment_method=channel,
            scenario_tag="account_takeover",
            timestamp=now_iso,
            amount=round(random.uniform(82000.0, 185000.0), 2),
            hour_of_day=random.randint(1, 4),
            tx_count_last_10min=random.randint(2, 4),
            distance_from_last_tx_km=round(random.uniform(1250.0, 4200.0), 2),
            amount_ratio_to_user_avg=round(random.uniform(7.5, 11.8), 2),
            is_new_device=1,
            is_international=1,
            merchant_risk_score=round(m_risk + random.uniform(-0.02, 0.05), 3),
        )

    raise ValueError(
        f"Unknown scenario '{scenario}'. Expected one of: "
        "normal, impossible_travel, card_testing, account_takeover"
    )
