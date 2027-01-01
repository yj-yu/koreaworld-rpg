// A failed dispatch can use the old trip. Once boarded, only AP arrival
// can complete a missing stretch of road. A player action never does.
export async function boardPhoneTaxi(G, destination, toggleCar, current = () => true) {
  if (G.online?.hour == null) return null;
  let traffic, fleet;
  try {
    [traffic, fleet] = await Promise.all([G.ensureTraffic(), G.ensureFleet()]);
    // autopilot() on its own returns true even while its module is loading.
    await Promise.all([traffic.prepareAutopilot(), fleet.prepareTaxi()]);
  } catch {
    return null;
  }
  if (!current() || !traffic.apm || !fleet.boardTaxi()) return null;
  toggleCar(true);
  if (G.st.mode !== 'drive' || !traffic.autopilot(true, destination.x, destination.z)) {
    if (G.st.mode === 'drive') G.setMode('walk');
    fleet.returnTaxi();
    return null;
  }
  return (cancel = false) => {
    if (cancel && !fleet.phoneTaxi) return 'exit';
    const seated = G.st.mode === 'drive' && fleet.phoneTaxi;
    if (!cancel && seated && traffic.autopiloting) return 'riding';
    const arrived = !cancel && seated && traffic.apm.AP.done;
    traffic.autopilot(false);
    if (arrived || cancel && seated) G.setMode('walk');
    // A driver taking the wheel keeps control until they get out.
    if (G.st.mode !== 'drive') fleet.returnTaxi();
    return arrived ? 'arrived' : 'exit';
  };
}
