import requests, json

BASE = 'http://localhost:3000/api/ghg/transition-planning?company=TestCorp&fy=FY2026'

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
    r = requests.post(BASE, json=ad)
    result = r.json()
    if not result.get('success'):
        print(f"FAILED: {ad['name']} - {result}")
        continue
    action = result.get('action', {})
    rec = {
        'id': str(result.get('insertedId', '?')),
        'name': action.get('name', ad['name']),
        'type': action.get('type', ad['type']),
        'netGhgAbatement': action.get('netGhgAbatement', 0),
        'netSavings': action.get('netSavings', 0),
        'paybackPeriod': action.get('paybackPeriod'),
        'marginalAbatementCost': action.get('marginalAbatementCost', 0),
        'isActive': action.get('isActive', ad['isActive']),
        'targetYear': action.get('targetYear', ad['targetYear']),
        'expectedEmissionReductionPct': action.get('expectedEmissionReductionPct', ad['expectedEmissionReductionPct']),
        'location': action.get('location', ad.get('location', '')),
    }
    created.append(rec)
    mac_str = f"{rec['marginalAbatementCost']:.2f}" if rec['marginalAbatementCost'] is not None else "N/A"
    pb_str = f"{rec['paybackPeriod']:.2f}" if rec['paybackPeriod'] is not None else "N/A"
    print(f"Created: {rec['name']:30s} type={rec['type']:10s} abatement={rec['netGhgAbatement']:>8.2f} savings={rec['netSavings']:>8.2f} payback={pb_str:>6} MAC={mac_str:>8} target={rec['targetYear']} active={rec['isActive']}")

with open('D:\\project-nextjs\\my-app\\test_actions.json', 'w') as f:
    json.dump(created, f, indent=2)

with open('D:\\project-nextjs\\my-app\\test_action_ids.txt', 'w') as f:
    for c in created:
        f.write(f"{c['id']}|{c['name']}|{c['netGhgAbatement']}|{c['isActive']}|{c['targetYear']}\n")

print(f"\n{len(created)} fresh actions created.")
