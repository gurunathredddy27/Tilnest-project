import requests, json, subprocess

BASE_GET = 'http://localhost:3000/api/ghg/transition-planning?company=TestCorp&financialYear=FY2026'
BASE_POST = 'http://localhost:3000/api/ghg/transition-planning?company=TestCorp&fy=FY2026'

def fetch():
    r = requests.get(BASE_GET)
    return r.json()

def toggle(aid, active):
    r = requests.post(BASE_POST, json={'_action': 'update', 'id': aid, 'isActive': active})
    return r.json()

# Load clean action metadata
with open('D:\\project-nextjs\\my-app\\test_action_ids.txt') as f:
    raw = [l.strip().split('|') for l in f.readlines()]
actions = [{'id': r[0], 'name': r[1], 'abatement': float(r[2]), 'active': r[3] == 'True', 'targetYear': int(r[4])} for r in raw]

def check(label, cond, exp, act):
    s = "PASS" if cond else "FAIL"
    print(f"  [{s}] {label}: exp={exp}, act={act}")

print("=" * 60)
print("  PHASE 5 FINAL VALIDATION")
print("=" * 60)

# BASELINE: scope1=4000 scope2=2500 scope3=3500 total=10000
# Growth rate: 0.03, baseline year: 2026, target years: [2030,2040,2050]
# BAU 2050 = 10000 * 1.03^24 = 20327.94
bau_2050 = 10000 * (1.03 ** 24)

# --- GET INITIAL STATE ---
print("\n--- FETCHING INITIAL STATE ---")
d = fetch()
actions_raw = d.get('actions', [])
print(f"  Total actions in DB: {len(actions_raw)}")
for a in actions_raw:
    sid = str(a.get('_id', '?'))[:16]
    print(f"    {a.get('name','?'):30s} id={sid}.. active={a.get('isActive')} abatement={a.get('netGhgAbatement',0)}")
print(f"  Baseline: scope1={d.get('baseline',{}).get('scope1')} scope2={d.get('baseline',{}).get('scope2')} scope3={d.get('baseline',{}).get('scope3')} total={d.get('baseline',{}).get('total')}")
print(f"  Projection years: {len(d.get('projection',{}).get('bau',[]))}")
print(f"  BAU 2050 total: {next((b for b in d.get('projection',{}).get('bau',[]) if b['year']==2050),{}).get('total','N/A')}")

# Identify active action count
active_actions = [a for a in actions_raw if a.get('isActive')]
active_abatement = sum(a.get('netGhgAbatement', 0) for a in active_actions)
print(f"  Active actions: {len(active_actions)} total abatement: {active_abatement}")

def assert_projection(d, label):
    p = d.get('projection', {})
    s = d.get('summary', {})
    ws = d.get('warmingScenarios', {})
    mac = d.get('macCurve', {})
    bau_2050_val = next((b for b in p.get('bau',[]) if b['year']==2050),{}).get('total',0)
    wa_2050_val = next((w for w in p.get('withActions',[]) if w['year']==2050),{}).get('total',0)
    ext_2050_val = next((e for e in p.get('externalTrends',[]) if e['year']==2050),{}).get('reduction',0)
    ssp1 = next((s for s in ws.get('scenarios',[]) if s['scenarioId']=='SSP1-2.6'),{})
    ssp1_ac = ssp1.get('summary',{}).get('actionContribution',0)
    ssp1_fe = ssp1.get('summary',{}).get('finalProjectedEmissions',0)
    
    print(f"\n--- ASSERTIONS: {label} ---")
    print(f"  State: {len(active_actions)} active, {len(actions_raw)} total")
    print(f"  BAU 2050={bau_2050_val:.2f}, WithAct 2050={wa_2050_val:.2f}, ExtTrends 2050={ext_2050_val:.2f}")
    print(f"  SSP1: actionContrib={ssp1_ac:.2f}, finalEmissions={ssp1_fe:.2f}")
    print(f"  MAC: {len(mac.get('points',[]))} points, totalAbatement={mac.get('totalAbatement',0):.2f}")
    print(f"  KPI: totalAbatement={s.get('totalAbatement',0):.2f}, totalSavings={s.get('totalSavings',0):.2f}")

# ============================================================
# TEST 1: 2 active actions (Solar PV 312.5 + Process 200 = 512.5)
# ============================================================
print("\n" + "-"*60)
print("TEST 1: 2 Active (Solar PV + Process) ---> Total abatement = 512.5")
print("-"*60)

d = fetch()
p = d.get('projection', {})
s = d.get('summary', {})

# BAU
b1 = next((b for b in p.get('bau',[]) if b['year']==2050),{}).get('total',0)
check("BAU 2050 = 10000 * 1.03^24", abs(b1 - bau_2050) < 10, round(bau_2050,2), round(b1,2))

# withActions = BAU - extTrends(0) - actionReductions
# In orchestrator, actionReductions computed per year across targetYears
# rampFactor = min(yearsFromNow / (targetYears[0] - baselineYear), 1)
# = min((2050-2026)/(2030-2026), 1) = min(24/4, 1) = 1
# actionReduction = netGhgAbatement * 1 = 512.5
# withActions = 20327.94 - 0 - 512.5 = 19815.44
wa_expected = b1 - 512.5
wa_actual = next((w for w in p.get('withActions',[]) if w['year']==2050),{}).get('total',0)
check("withActions 2050 = BAU - 512.5", abs(wa_actual - wa_expected) < 10, round(wa_expected,2), round(wa_actual,2))

# external trends = 0 (all disabled)
ext_actual = next((e for e in p.get('externalTrends',[]) if e['year']==2050),{}).get('reduction',0)
check("extTrends 2050 = 0", ext_actual == 0, 0, ext_actual)

# SSP: actionContribution
# In SSP calculator, computeActionReductionsByScope for active actions:
# For 2050: Solar ramp = min(24 / (2028-2026), 1) = min(12, 1) = 1 => 312.5
# Process ramp = min(24 / (2027-2026), 1) = min(24, 1) = 1 => 200
# Total at 2050 = 512.5
ws = d.get('warmingScenarios', {})
ssp1 = next((s for s in ws.get('scenarios',[]) if s['scenarioId']=='SSP1-2.6'),{})
ssp1_ac = ssp1.get('summary',{}).get('actionContribution',0)
check("SSP1 actionContribution = 512.5 (last year total)",
      abs(ssp1_ac - 512.5) < 10, 512.5, round(ssp1_ac, 2))

# MAC: 2 points (only active actions)
mac = d.get('macCurve', {})
check("MAC points = 2", len(mac.get('points',[])) == 2, 2, len(mac.get('points',[])))

# KPI totalAbatement
check("KPI totalAbatement = 512.5",
      abs(s.get('totalAbatement',0) - 512.5) < 1, 512.5, round(s.get('totalAbatement',0), 2))

# KPI totalSavings = 12500 (only Solar PV has savings)
check("KPI totalSavings = 12500",
      abs(s.get('totalSavings',0) - 12500) < 1, 12500, round(s.get('totalSavings',0), 2))

# ============================================================
# TEST 2: Toggle EV Fleet ON (3 active: 312.5+200+150.5=663)
# ============================================================
print("\n" + "-"*60)
print("TEST 2: Toggle EV Fleet ON -> 3 active (663 abatement)")
print("-"*60)

ev = [a for a in actions if a['name'] == 'EV Fleet Transition'][0]
toggle(ev['id'], True)

d = fetch()
p = d.get('projection', {})
s = d.get('summary', {})
b2 = next((b for b in p.get('bau',[]) if b['year']==2050),{}).get('total',0)

wa_expected = b2 - 663.0
wa_actual = next((w for w in p.get('withActions',[]) if w['year']==2050),{}).get('total',0)
check("withActions 2050 = BAU - 663.0", abs(wa_actual - wa_expected) < 10, round(wa_expected,2), round(wa_actual,2))

ws = d.get('warmingScenarios', {})
ssp1 = next((s for s in ws.get('scenarios',[]) if s['scenarioId']=='SSP1-2.6'),{})
ssp1_ac = ssp1.get('summary',{}).get('actionContribution',0)
check("SSP1 actionContribution = 663.0", abs(ssp1_ac - 663.0) < 10, 663.0, round(ssp1_ac, 2))

mac = d.get('macCurve', {})
check("MAC points = 3", len(mac.get('points',[])) == 3, 3, len(mac.get('points',[])))

check("KPI totalAbatement = 663",
      abs(s.get('totalAbatement',0) - 663.0) < 1, 663.0, round(s.get('totalAbatement',0), 2))

# ============================================================
# TEST 3: Toggle ALL ON (4 active: 312.5+200+150.5+80.5=743.5)
# ============================================================
print("\n" + "-"*60)
print("TEST 3: Toggle Waste ON -> 4 active (743.5 abatement)")
print("-"*60)

waste = [a for a in actions if a['name'] == 'Waste-to-Energy'][0]
toggle(waste['id'], True)

d = fetch()
p = d.get('projection', {})
s = d.get('summary', {})
b3 = next((b for b in p.get('bau',[]) if b['year']==2050),{}).get('total',0)

wa_expected = b3 - 743.5
wa_actual = next((w for w in p.get('withActions',[]) if w['year']==2050),{}).get('total',0)
check("withActions 2050 = BAU - 743.5", abs(wa_actual - wa_expected) < 10, round(wa_expected,2), round(wa_actual,2))

ws = d.get('warmingScenarios', {})
ssp1 = next((s for s in ws.get('scenarios',[]) if s['scenarioId']=='SSP1-2.6'),{})
ssp1_ac = ssp1.get('summary',{}).get('actionContribution',0)
check("SSP1 actionContribution = 743.5", abs(ssp1_ac - 743.5) < 10, 743.5, round(ssp1_ac, 2))

mac = d.get('macCurve', {})
check("MAC points = 4", len(mac.get('points',[])) == 4, 4, len(mac.get('points',[])))

check("KPI totalAbatement = 743.5",
      abs(s.get('totalAbatement',0) - 743.5) < 1, 743.5, round(s.get('totalAbatement',0), 2))

# ============================================================
# TEST 4: Toggle ALL OFF (0 active -> abatement=0)
# ============================================================
print("\n" + "-"*60)
print("TEST 4: Toggle ALL OFF -> 0 active (abatement=0)")
print("-"*60)

for a in actions:
    toggle(a['id'], False)

d = fetch()
p = d.get('projection', {})
s = d.get('summary', {})
b4 = next((b for b in p.get('bau',[]) if b['year']==2050),{}).get('total',0)
wa4 = next((w for w in p.get('withActions',[]) if w['year']==2050),{}).get('total',0)

check("withActions 2050 = BAU 2050 (no reductions)", abs(wa4 - b4) < 1, b4, wa4)

ws = d.get('warmingScenarios', {})
ssp1 = next((s for s in ws.get('scenarios',[]) if s['scenarioId']=='SSP1-2.6'),{})
ssp1_ac = ssp1.get('summary',{}).get('actionContribution',0)
check("SSP1 actionContribution = 0", abs(ssp1_ac) < 1, 0, round(ssp1_ac, 2))

mac = d.get('macCurve', {})
check("MAC points = 0", len(mac.get('points',[])) == 0, 0, len(mac.get('points',[])))

check("KPI totalAbatement = 0", abs(s.get('totalAbatement',0)) < 1, 0, round(s.get('totalAbatement',0), 2))

# ============================================================
# TEST 5: Persistence (re-fetch)
# ============================================================
print("\n" + "-"*60)
print("TEST 5: Persistence after re-fetch")
print("-"*60)

d2 = fetch()
p2 = d2.get('projection', {})
s2 = d2.get('summary', {})
b5 = next((b for b in p2.get('bau',[]) if b['year']==2050),{}).get('total',0)
wa5 = next((w for w in p2.get('withActions',[]) if w['year']==2050),{}).get('total',0)
ws2 = d2.get('warmingScenarios', {})
ssp1_2 = next((s for s in ws2.get('scenarios',[]) if s['scenarioId']=='SSP1-2.6'),{})
ssp1_ac2 = ssp1_2.get('summary',{}).get('actionContribution',0)
mac2 = d2.get('macCurve', {})

check("BAU unchanged", abs(b5 - b4) < 1, b4, b5)
check("withActions unchanged", abs(wa5 - wa4) < 1, wa4, wa5)
check("SSP1 unchanged", abs(ssp1_ac2 - ssp1_ac) < 1, round(ssp1_ac,2), round(ssp1_ac2,2))
check("MAC points unchanged", len(mac2.get('points',[])) == len(mac.get('points',[])), len(mac.get('points',[])), len(mac2.get('points',[])))
check("totalAbatement unchanged", abs(s2.get('totalAbatement',0) - s.get('totalAbatement',0)) < 1, round(s.get('totalAbatement',0),2), round(s2.get('totalAbatement',0),2))

# ============================================================
# TEST 6: Toggle ONE back ON
# ============================================================
print("\n" + "-"*60)
print("TEST 6: Toggle Solar PV back ON -> 1 active (312.5)")
print("-"*60)

solar = [a for a in actions if a['name'] == 'Solar PV Installation'][0]
toggle(solar['id'], True)

d = fetch()
p = d.get('projection', {})
s = d.get('summary', {})
b6 = next((b for b in p.get('bau',[]) if b['year']==2050),{}).get('total',0)

wa_expected = b6 - 312.5
wa_actual = next((w for w in p.get('withActions',[]) if w['year']==2050),{}).get('total',0)
check("withActions 2050 = BAU - 312.5", abs(wa_actual - wa_expected) < 10, round(wa_expected,2), round(wa_actual,2))

ws = d.get('warmingScenarios', {})
ssp1 = next((s for s in ws.get('scenarios',[]) if s['scenarioId']=='SSP1-2.6'),{})
ssp1_ac = ssp1.get('summary',{}).get('actionContribution',0)
check("SSP1 actionContribution = 312.5", abs(ssp1_ac - 312.5) < 10, 312.5, round(ssp1_ac, 2))

mac = d.get('macCurve', {})
check("MAC points = 1", len(mac.get('points',[])) == 1, 1, len(mac.get('points',[])))

# ============================================================
# TEST 7: Financial Year switch
# ============================================================
print("\n" + "-"*60)
print("TEST 7: Switch Financial Year to FY2025")
print("-"*60)

print("  Seeding FY2025 baseline (scope1=3500 scope2=2000 scope3=3000 total=8500)...")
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
  await db.collection('ghg_transition_actions').deleteMany({company:'TestCorp', financialYear:'FY2025'});
  console.log('FY2025 seeded');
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
abate_fy25 = fy25c.get('action',{}).get('netGhgAbatement','?')
print(f"  Created FY2025 action: netGhgAbatement={abate_fy25} (expected 200: scope2=2000, pct=10%)")

r = requests.get('http://localhost:3000/api/ghg/transition-planning?company=TestCorp&financialYear=FY2025')
df = r.json()
pf = df.get('projection', {})
sf = df.get('summary', {})

# FY2025: baselineYear from FY2025 -> 2025
# BAU 2050: 8500 * 1.03^25 = 17797.11
bau_fy25 = 8500 * (1.03 ** 25)
b_fy25 = next((b for b in pf.get('bau',[]) if b['year']==2050),{}).get('total',0)
check("FY2025 BAU 2050 computed correctly", abs(b_fy25 - bau_fy25) < 10, round(bau_fy25,2), round(b_fy25,2))

# BAU should differ from FY2026
b_fy26 = next((b for b in p.get('bau',[]) if b['year']==2050),{}).get('total',0)
check("FY2025 BAU differs from FY2026 BAU (different baseline+year)",
      abs(b_fy25 - b_fy26) > 100, "diff > 100", round(abs(b_fy25 - b_fy26), 2))

# Action abatement uses FY2025 baseline (scope2=2000)
check("FY2025 action uses FY2025 baseline (scope2=2000, pct=10% => 200)",
      abs(sf.get('totalAbatement',0) - 200) < 1, 200, round(sf.get('totalAbatement',0), 2))

# ============================================================
# TEST 8: State consistency after FY switch
# ============================================================
print("\n" + "-"*60)
print("TEST 8: State consistency checks")
print("-"*60)

d = fetch()
active_actions = [a for a in d.get('actions',[]) if a.get('isActive')]
active_abatement = sum(a.get('netGhgAbatement', 0) for a in active_actions)
check("FY2026 state unchanged by FY2025 ops (1 active, abatement=312.5)",
      abs(active_abatement - 312.5) < 1, 312.5, round(active_abatement, 2))

ws = d.get('warmingScenarios', {})
for sc in ws.get('scenarios', []):
    traj = sc.get('trajectory', [])
    last = traj[-1] if traj else {}
    check(f"SSP {sc['scenarioId']}: {len(traj)} pts, ends {last.get('year','?')}",
          len(traj) == 25 and (last.get('year') == 2050 if last else False),
          "25 pts, ends 2050", f"{len(traj)} pts, ends {last.get('year','?')}")
    check(f"SSP {sc['scenarioId']}: no negative values",
          all(p['total'] >= 0 for p in traj), True, True)

mac = d.get('macCurve', {})
check("MAC has profitableCount", 'profitableCount' in mac, True, True)
check("MAC has weightedAverageMAC", 'weightedAverageMAC' in mac, True, True)
pt_sum = sum(p.get('totalAbatement', 0) for p in mac.get('points', []))
check("MAC totalAbatement = sum of point abatements",
      abs(mac.get('totalAbatement', 0) - pt_sum) < 1, pt_sum, mac.get('totalAbatement', 0))

# ============================================================
# SUMMARY
# ============================================================
print("\n" + "="*60)
print("  VALIDATION COMPLETE")
print("="*60)
