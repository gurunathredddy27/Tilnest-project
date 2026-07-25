import requests, json, sys
from pymongo import MongoClient

BASE = 'http://localhost:3000/api/ghg/transition-planning'

# 1. Seed baseline via direct MongoDB
client = MongoClient('mongodb://localhost:27017')
db = client['tilnest']
db.ghg_entries.delete_many({'company': 'TestCorp', 'financialYear': 'FY2026'})
db.ghg_entries.insert_many([
    {'company': 'TestCorp', 'financialYear': 'FY2026', 'scope': 'scope1', 'emissions': 4000},
    {'company': 'TestCorp', 'financialYear': 'FY2026', 'scope': 'scope2', 'emissions': 2500},
    {'company': 'TestCorp', 'financialYear': 'FY2026', 'scope': 'scope3', 'emissions': 3500},
])
print('Baseline seeded: scope1=4000, scope2=2500, scope3=3500')

# 2. Clear actions for TestCorp FY2026
db.ghg_transition_actions.delete_many({'company': 'TestCorp', 'financialYear': 'FY2026'})

# 3. Create 4 diverse actions via API
actions_data = [
    {'_action': 'create', 'company': 'TestCorp', 'financialYear': 'FY2026', 'name': 'Solar PV Installation', 'type': 'ENERGY',
     'targetYear': 2028, 'capitalInvestment': 250000, 'expectedEnergySavingsKwh': 50000, 'currentUtilityRate': 0.25,
     'expectedEmissionReductionPct': 12.5, 'isActive': True, 'location': 'Melbourne HQ', 'annualReductionTCO2e': 312.5,
     'baselineScope1': 4000, 'baselineScope2': 2500, 'baselineScope3': 3500},
    {'_action': 'create', 'company': 'TestCorp', 'financialYear': 'FY2026', 'name': 'Process Electrification', 'type': 'PROCESS',
     'targetYear': 2027, 'capitalInvestment': 80000, 'expectedEnergySavingsKwh': 0, 'currentUtilityRate': 0.25,
     'expectedEmissionReductionPct': 5.0, 'isActive': True, 'location': 'Factory A', 'annualReductionTCO2e': 200,
     'baselineScope1': 4000, 'baselineScope2': 2500, 'baselineScope3': 3500},
    {'_action': 'create', 'company': 'TestCorp', 'financialYear': 'FY2026', 'name': 'EV Fleet Transition', 'type': 'TRANSPORT',
     'targetYear': 2030, 'capitalInvestment': 450000, 'expectedEnergySavingsKwh': 0, 'currentUtilityRate': 0.25,
     'expectedEmissionReductionPct': 4.3, 'isActive': False, 'location': 'National Fleet', 'annualReductionTCO2e': 150,
     'baselineScope1': 4000, 'baselineScope2': 2500, 'baselineScope3': 3500},
    {'_action': 'create', 'company': 'TestCorp', 'financialYear': 'FY2026', 'name': 'Waste-to-Energy', 'type': 'WASTE',
     'targetYear': 2029, 'capitalInvestment': 60000, 'expectedEnergySavingsKwh': 0, 'currentUtilityRate': 0.25,
     'expectedEmissionReductionPct': 2.3, 'isActive': False, 'location': 'Factory B', 'annualReductionTCO2e': 80,
     'baselineScope1': 4000, 'baselineScope2': 2500, 'baselineScope3': 3500},
]

created = []
for ad in actions_data:
    r = requests.post(f'{BASE}?company=TestCorp&fy=FY2026', json=ad)
    result = r.json()
    action = result.get('action', {})
    created.append({
        'id': str(result.get('insertedId', '?')),
        'name': action.get('name', ad['name']),
        'netGhgAbatement': action.get('netGhgAbatement', '?'),
        'netSavings': action.get('netSavings', '?'),
        'paybackPeriod': action.get('paybackPeriod', '?'),
        'isActive': action.get('isActive', ad['isActive']),
    })
    print(f"Created: {ad['name']:30s} id={created[-1]['id']:24s} abatement={created[-1]['netGhgAbatement']:>8} savings={created[-1]['netSavings']:>8} payback={created[-1]['paybackPeriod']:>6} active={created[-1]['isActive']}")

# Save for later use
with open('D:\\project-nextjs\\my-app\\test_actions.json', 'w') as f:
    json.dump(created, f, indent=2)
print("\nActions saved to test_actions.json")
