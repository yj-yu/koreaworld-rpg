// Traffic can flag an active bus for recycling when streamed roads
// change. A value of 1 only requests retirement once out of sight.
// A replacement always gets a new spawn number, even in the same slot.
export function busInService(bus, spawn) {
  return bus?.active && !bus.off && (!bus.respawn || bus.respawn === 1) && bus.spawnN === spawn;
}

// Only the first person to finish boarding at this stop gets an offer.
// Vehicles are pooled. A route number, or even a vehicle alone, is not a trip.
export function createBusSeats({ trip, journal, self, now = Date.now }) {
  let arrivals = new WeakMap(), current, given;
  function board(bus, person) {
    if (!person?.uuid || !person.displayName || person.uuid === self() || bus.doorAt == null || bus.hw) return;
    const prev = arrivals.get(bus);
    if (prev?.stop === bus.doorAt && prev.spawn === bus.spawnN) return;
    arrivals.set(bus, { stop:bus.doorAt, spawn:bus.spawnN, id:person.uuid, name:person.displayName });
  }

  // An earlier stop ends personal help, but an explicit alighting
  // request belongs to the player. Keep it through the same ride.
  function alight(bus, person) {
    if (!given || given.left || given.id !== person?.uuid || given.ride.bus !== bus ||
        given.ride.spawn !== bus.spawnN || given.ride !== trip()) return;
    given.left = true;
    given.exitDoor = bus.doorAt;
  }

  function view() {
    const ride = trip(), bus = ride?.bus;
    if (!busInService(bus, ride?.spawn)) return null;
    if (given?.ride === ride) return given;
    const rider = arrivals.get(bus);
    if (!rider || rider.stop !== bus.doorAt || rider.spawn !== bus.spawnN ||
        rider.id === self() || !(bus.motion[2] > 0)) return null;
    if (current?.ride === ride && current.rider === rider) return current;
    const choice = { ride, rider, name:rider.name, offer() {
      // Recheck the button's passenger, even between two half-second UI polls.
      if (view() !== choice) return false;
      const log = journal(), ref = now();
      if (!log.apply({type:'seat',id:rider.id,at:ref})) return false;
      arrivals.delete(bus);
      given = { ride, id:rider.id, name:rider.name, atStop:ride.stops, left:false,
        // The slower UI poll may see the helper step out at the very
        // door we requested. They were still with us on arrival.
        get away() { return this.left && (bus.doorAt == null || bus.doorAt !== this.exitDoor); },
        guided() {
          if (given === this && !this.away && log === journal())
            log.apply({type:'guideSeat',id:rider.id,at:now(),ref});
        }
      };
      return true;
    }};
    current = choice;
    return current;
  }

  return { board, alight, view, reset() {
    arrivals = new WeakMap();
    current = given = null;
  }};
}
