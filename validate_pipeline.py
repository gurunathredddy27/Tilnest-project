import requests, json, sys, subprocess

BASE_GET = 'http://localhost:3000/api/ghg/transition-planning?company=TestCorp&financialYear=FY2026'
BASE_POST = 'http://localhost:3000/api/ghg/transition-planning?company=TestCorp&fy=FY2026'
BASE_GET_FY25 = 'http://localhost:3000/api/ghg/transition-planning?company=TestCorp&financialYear=FY2025'

def fetch():
    r = requests.get(BASE_GET)
    return r.json()

def toggle(action_id, is_active):
    r = requests.post(BASE_POST, json={'_action': 'update', 'id': action_id, 'isActive': is_active})
    return r.json()

def extract_kpis(d):
    s = d.get('summary', {})
    p = d.get('projection', {})
    bau_2050 = next((b for b in p.get('bau', []) if b['year'] == 2050), {})
    wa_2050 = next((w for w in p.get('withActions', []) if w['year'] == 2050), {})
    ext_2050 = next((e for e in p.get('externalTrends', []) if e['year'] == 2050), {})
    ws = d.get('warmingScenarios', {})
    ssp1 = next((s for s in ws.get('scenarios', []) if s['scenarioId'] == 'SSP1-2.6'), {})
    mac = d.get('macCurve', {})
    return {
        'totalAbatement': s.get('totalAbatement', 0),
        'totalSavings': s.get('totalSavings', 0),
        'averagePayback': s.get('averagePayback', 0),
        'actionCount': s.get('actionCount', 0),
        'bau_2050': bau_2050.get('total', 0),
        'withActions_2050': wa_2050.get('total', 0),
        'extTrends_2050_reduction': ext_2050.get('reduction', 0),
        'ssp1_actionContribution': ssp1.get('summary', {}).get('actionContribution', 0),
        'ssp1_finalEmissions': ssp1.get('summary', {}).get('finalProjectedEmissions', 0),
        'mac_points': len(mac.get('points', [])),
        'mac_totalAbatement': mac.get('totalAbatement', 0),
    }

def print_state(label, k):
    print(f"\n{'='*60}")
    print(f"  {label}")
    print(f"{'='*60}")
    print(f"  Actions active: {k['actionCount']}")
    print(f"  KPIs:      abatement={k['totalAbatement']:>10.2f}  savings=${k['totalSavings']:>10.2f}  avgPayback={k['averagePayback']:>6.2f}")
    print(f"  Projection:  BAU2050={k['bau_2050']:>10.2f}  WithAct2050={k['withActions_2050']:>10.2f}  ExtTrends2050={k['extTrends_2050_reduction']:>10.2f}")
    print(f"  SSP1:      actionContrib={k['ssp1_actionContribution']:>10.2f}  finalEmissions={k['ssp1_finalEmissions']:>10.2f}")
    print(f"  MAC:       {k['mac_points']} points, totalAbatement={k['mac_totalAbatement']:>10.2f}")

def check(label, condition, expected, actual):
    status = "PASS" if condition else "FAIL"
    print(f"    [{status}] | {label}: expected={expected}, actual={actual}")

print("")
print("=" * 60)
print("  PHASE 5 END-TO-END VALIDATION")
print("=" * 60)
print("   Baseline: scope1=4000, scope2=2500, scope3=3500, total=10000")
print("   Actions: Solar PV(312.5,active), Process(200,active),")
print("            EV Fleet(150.5,inactive), Waste(80.5,inactive)")
print("   External Trends: all disabled => 0 reduction")
print("   Annual Growth Rate: 3%")
print("   Baseline year: 2026")

with open('D:\\project-nextjs\\my-app\\test_action_ids.txt', 'r') as f:
    lines = f.readlines()
actions = []
for l in lines:
    parts = l.strip().split('|')
    actions.append({'id': parts[0], 'name': parts[1], 'abatement': float(parts[2]), 'active': parts[3] == 'True'})

for a in actions:
    print(f"   Action: {a['name']:30s} id={a['id'][:16]}.. abatement={a['abatement']:>6.2f} active={a['active']}")

# EXPECTED VALUES
bau_2050_expected = 10000 * (1.03 ** 24)  # 20328.1

# --- TEST 1: Initial state (2 active: Solar + Process) ---
print("\n--- TEST 1: Initial State (2 active: Solar PV + Process) ---")
d = fetch()
k = extract_kpis(d)
print_state("STATE: 2 Active Actions", k)

check("BAU 2050 ~ 20328",
      abs(k['bau_2050'] - bau_2050_expected) < 10,
      round(bau_2050_expected, 2), round(k['bau_2050'], 2))

wa = bau_2050_expected - 512.5
check("withActions 2050 = BAU - 512.5",
      abs(k['withActions_2050'] - wa) < 10,
      round(wa, 2), round(k['withActions_2050'], 2))

check("extTrends 2050 = 0 (all disabled)",
      k['extTrends_2050_reduction'] == 0, 0, k['extTrends_2050_reduction'])

check("SSP1 actionContribution ~ 512.5",
      abs(k['ssp1_actionContribution'] - 512.5) < 10, 512.5, round(k['ssp1_actionContribution'], 2))

check("MAC points = 2 (active only)",
      k['mac_points'] == 2, 2, k['mac_points'])

check("MAC totalAbatement = 512.5",
      abs(k['mac_totalAbatement'] - 512.5) < 1, 512.5, round(k['mac_totalAbatement'], 2))

check("actionCount = 4",
      k['actionCount'] == 4, 4, k['actionCount'])

check("totalAbatement KPI = 512.5",
      abs(k['totalAbatement'] - 512.5) < 1, 512.5, round(k['totalAbatement'], 2))

check("totalSavings = 12500 (Solar PV only)",
      abs(k['totalSavings'] - 12500) < 1, 12500, round(k['totalSavings'], 2))

# --- TEST 2: Toggle EV Fleet ON ---
print("\n--- TEST 2: Toggle EV Fleet ON -> 3 active ---")
ev = [a for a in actions if a['name'] == 'EV Fleet Transition'][0]
r = toggle(ev['id'], True)
check("toggle EV ON returns success", r.get('success') == True, True, r.get('success'))

d = fetch()
k = extract_kpis(d)
print_state("STATE: 3 Active Actions", k)

check("withActions 2050 decreased vs Test 1",
      k['withActions_2050'] < 19815, "< 19815", round(k['withActions_2050'], 2))

wa = bau_2050_expected - 663.0
check("withActions 2050 = BAU - 663.0",
      abs(k['withActions_2050'] - wa) < 10,
      round(wa, 2), round(k['withActions_2050'], 2))

check("SSP1 actionContribution ~ 663.0",
      abs(k['ssp1_actionContribution'] - 663.0) < 10, 663.0, round(k['ssp1_actionContribution'], 2))

check("MAC points = 3",
      k['mac_points'] == 3, 3, k['mac_points'])

check("totalAbatement = 663",
      abs(k['totalAbatement'] - 663.0) < 1, 663.0, round(k['totalAbatement'], 2))

# --- TEST 3: Toggle Waste ON ---
print("\n--- TEST 3: Toggle Waste ON -> 4 active ---")
waste = [a for a in actions if a['name'] == 'Waste-to-Energy'][0]
r = toggle(waste['id'], True)
check("toggle Waste ON returns success", r.get('success') == True, True, r.get('success'))

d = fetch()
k = extract_kpis(d)
print_state("STATE: 4 Active Actions", k)

wa = bau_2050_expected - 743.5
check("withActions 2050 = BAU - 743.5",
      abs(k['withActions_2050'] - wa) < 10,
      round(wa, 2), round(k['withActions_2050'], 2))

check("SSP1 actionContribution ~ 743.5",
      abs(k['ssp1_actionContribution'] - 743.5) < 10, 743.5, round(k['ssp1_actionContribution'], 2))

check("MAC points = 4",
      k['mac_points'] == 4, 4, k['mac_points'])

check("totalAbatement = 743.5",
      abs(k['totalAbatement'] - 743.5) < 1, 743.5, round(k['totalAbatement'], 2))

# --- TEST 4: Toggle ALL OFF ---
print("\n--- TEST 4: Toggle ALL OFF -> 0 active ---")
for a in actions:
    r = toggle(a['id'], False)
    check(f"toggle {a['name']} OFF", r.get('success') == True, True, r.get('success'))

d = fetch()
k = extract_kpis(d)
print_state("STATE: 0 Active Actions", k)

check("withActions 2050 = BAU 2050 (no reductions)",
      abs(k['withActions_2050'] - k['bau_2050']) < 1, k['bau_2050'], k['withActions_2050'])

check("SSP1 actionContribution = 0",
      abs(k['ssp1_actionContribution']) < 1, 0, round(k['ssp1_actionContribution'], 2))

check("MAC points = 0",
      k['mac_points'] == 0, 0, k['mac_points'])

check("totalAbatement = 0",
      abs(k['totalAbatement']) < 1, 0, round(k['totalAbatement'], 2))

# --- TEST 5: Persistence after re-fetch ---
print("\n--- TEST 5: Persistence after re-fetch ---")
d2 = fetch()
k2 = extract_kpis(d2)
check("BAU unchanged", abs(k2['bau_2050'] - k['bau_2050']) < 1, k['bau_2050'], k2['bau_2050'])
check("withActions unchanged", abs(k2['withActions_2050'] - k['withActions_2050']) < 1, k['withActions_2050'], k2['withActions_2050'])
check("SSP1 unchanged", abs(k2['ssp1_actionContribution'] - k['ssp1_actionContribution']) < 1, k['ssp1_actionContribution'], k2['ssp1_actionContribution'])
check("MAC points unchanged", k2['mac_points'] == k['mac_points'], k['mac_points'], k2['mac_points'])
check("totalAbatement unchanged", abs(k2['totalAbatement'] - k['totalAbatement']) < 1, k['totalAbatement'], k2['totalAbatement'])

# --- TEST 6: Toggle ONE back ON ---
print("\n--- TEST 6: Toggle Solar PV back ON -> 1 active ---")
solar = [a for a in actions if a['name'] == 'Solar PV Installation'][0]
r = toggle(solar['id'], True)
check("toggle Solar ON", r.get('success') == True, True, r.get('success'))

d = fetch()
k = extract_kpis(d)
print_state("STATE: 1 Active Action (Solar PV)", k)

wa = bau_2050_expected - 312.5
check("withActions 2050 = BAU - 312.5",
      abs(k['withActions_2050'] - wa) < 10,
      round(wa, 2), round(k['withActions_2050'], 2))

check("SSP1 actionContribution ~ 312.5",
      abs(k['ssp1_actionContribution'] - 312.5) < 10, 312.5, round(k['ssp1_actionContribution'], 2))

check("MAC points = 1",
      k['mac_points'] == 1, 1, k['mac_points'])

# --- TEST 7: Switch Financial Year ---
print("\n--- TEST 7: Switch Financial Year to FY2025 ---")
print("   Seeding FY2025 baseline (scope1=3500, scope2=2000, scope3=3000, total=8500)...")
subprocess.run(['node', '--require', 'dotenv/config', '-e', '''
require('dotenv').config({path: 'D:/project-nextjs/my-app/.env.local'});
const {MongoClient} = require('mongodb');
async function main() {
  const c = new MongoClient(process.env.MONGODB_URI);
  await c.connect();
  const db = c.db('tilnest');
  await db.collection('ghg_entries').deleteMany({company:'TestCorp', financialYear:'FY2025'});
  await db.collection('ghg_entries').insertMany([
    {company:'TestCorp', financialYear:'FY2025', scope:'scope1', emissions: 3500},
    {company:'TestCorp', financialYear:'FY2025', scope:'scope2', emissions: 2000},
    {company:'TestCorp', financialYear:'FY2025', scope:'scope3', emissions: 3000},
  ]);
  console.log('FY2025 baseline seeded');
  await c.close();
}
main().catch(e=>{console.error(e);process.exit(1);});
'''], cwd='D:\\project-nextjs\\my-app')

# Create an action for FY2025
r = requests.post('http://localhost:3000/api/ghg/transition-planning?company=TestCorp&fy=FY2025', json={
    '_action': 'create', 'company': 'TestCorp', 'financialYear': 'FY2025', 'name': 'FY2025 Solar',
    'type': 'ENERGY', 'targetYear': 2028, 'capitalInvestment': 100000, 'expectedEnergySavingsKwh': 20000,
    'currentUtilityRate': 0.25, 'expectedEmissionReductionPct': 10, 'isActive': True,
    'location': 'Test', 'annualReductionTCO2e': 200,
    'baselineScope1': 3500, 'baselineScope2': 2000, 'baselineScope3': 3000,
})
fy25c = r.json()
print(f"   FY2025 action created: netGhgAbatement={fy25c.get('action',{}).get('netGhgAbatement','?')}")

r = requests.get(BASE_GET_FY25)
d_fy25 = r.json()
k_fy25 = extract_kpis(d_fy25)
print_state("STATE: FY2025 (total=8500, 1 action)", k_fy25)

bau_fy25 = 8500 * (1.03 ** 25)
check("FY2025 BAU 2050 computed correctly",
      abs(k_fy25['bau_2050'] - bau_fy25) < 10,
      round(bau_fy25, 2), round(k_fy25['bau_2050'], 2))

check("FY2025 BAU differs from FY2026 BAU",
      abs(k_fy25['bau_2050'] - k['bau_2050']) > 100,
      "diff > 100", round(abs(k_fy25['bau_2050'] - k['bau_2050']), 2))

# FY2025 ENERGY: scope2=2000, pct=10 => pctBased=200 > 0 => abatement=200
check("FY2025 action abatement uses FY2025 baseline",
      abs(k_fy25['totalAbatement'] - 200) < 1, 200, round(k_fy25['totalAbatement'], 2))

# --- TEST 8: State consistency ---
print("\n--- TEST 8: State consistency checks ---")
d = fetch()
k = extract_kpis(d)
check("FY2026 state unchanged by FY2025 ops",
      abs(k['totalAbatement'] - 312.5) < 1, 312.5, round(k['totalAbatement'], 2))

ws = d.get('warmingScenarios', {})
for s in ws.get('scenarios', []):
    traj = s.get('trajectory', [])
    last = traj[-1] if traj else {}
    check(f"SSP {s['scenarioId']}: {len(traj)} points, final year {last.get('year','?')}",
          len(traj) == 25 and (last.get('year') == 2050 if last else False),
          "25 pts, ends 2050", f"{len(traj)} pts, ends {last.get('year','?')}")
    check(f"SSP {s['scenarioId']}: no negative values",
          all(p['total'] >= 0 for p in traj), True, True)

mac = d.get('macCurve', {})
check("MAC has profitableCount field", 'profitableCount' in mac, True, True)
check("MAC has weightedAverageMAC field", 'weightedAverageMAC' in mac, True, True)
pt_sum = sum(p.get('totalAbatement', 0) for p in mac.get('points', []))
check("MAC totalAbatement = sum of points",
      abs(mac.get('totalAbatement', 0) - pt_sum) < 1, pt_sum, mac.get('totalAbatement', 0))

print("")
print("=" * 60)
print("  VALIDATION COMPLETE")
print("=" * 60)
