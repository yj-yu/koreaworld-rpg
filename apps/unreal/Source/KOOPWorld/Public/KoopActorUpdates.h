#pragma once

// A model can have many mesh parts. Compare its source poses just once.
// Light parameters and articulated flight poses have independent inputs.
namespace KoopActorUpdates
{
struct Changes
{
    bool Body, Steer, Spin;

    bool Upload(bool Articulated, bool Steers, bool Spins) const
    {
        return Body || Articulated || (Steers && Steer) || (Spins && Spin);
    }
};

// Each non-null axle array has exactly one (steer, spin) pair per body.
// Compare at full precision, including slot order. No distance threshold,
// interpolation, content hash or readback from a render component.
template<class Pose, class Axle>
Changes Compare(int Before, const Pose* Old, const Axle* Was,
                int Count, const Pose* Next, const Axle* Now)
{
    constexpr Changes All{true,true,true};
    if (Before != Count) return All;
    Changes Result{false, false, false};
    for (int I = 0; I < Count; ++I)
    {
        if (!Old[I].Equals(Next[I], 0.)) return All;
        if (Was && Now)
        {
            Result.Steer |= Was[I].X != Now[I].X;
            Result.Spin |= Was[I].Y != Now[I].Y;
        }
    }
    // Attaching or detaching a rig must restore each moving part,
    // even if its parent is parked at precisely the same location.
    if ((Was == nullptr) != (Now == nullptr)) return {false, true, true};
    return Result;
}
}
