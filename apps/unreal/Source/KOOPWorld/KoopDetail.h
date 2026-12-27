#pragma once

// Presentation only. Distance is in UE centimetres. A short return band
// keeps the same mesh when the player rests right on a threshold.
namespace KoopDetail
{
    inline unsigned char Select(double Distance, unsigned char Previous, bool Detail, bool Ultra,
                                bool Cinematic = false)
    {
        // Keep the same hysteresis and incomplete-tier fallback at a longer range.
        if (Cinematic) Distance *= .5;
        if (Ultra && Distance < (Previous == 2 ? 4700.0 : 4000.0)) return 2;
        if (Detail && Distance < (Previous != 0 ? 12000.0 : 11000.0)) return 1;
        return 0;
    }
}

// Keep one stable placement row per visible instance. UE's SetRemoveSwap
// moves the final instance into a freed slot. All parts of a model must
// perform the same operation. Never write rendering slots to a save.
namespace KoopDetail
{
    struct Entry
    {
        int Slot = -1;
        unsigned char Tier = 0;
    };

    struct Change
    {
        int Removed;
        int Added;
    };

    // Owner holds a preallocated row array per tier. No per-frame allocation.
    template<class Rows, class Owners>
    Change Reassign(int Row, unsigned char NewTier, Rows& Entries, Owners& Owner, int (&Count)[3])
    {
        Entry& E = Entries[Row];
        const int Removed = E.Slot;
        if (Removed >= 0)
        {
            if (E.Tier == NewTier) return {-1, -1};
            const int Tail = Owner[E.Tier][--Count[E.Tier]];
            Owner[E.Tier][Removed] = Tail;
            Entries[Tail].Slot = Removed;
        }
        E = {Count[NewTier]++, NewTier};
        Owner[NewTier][E.Slot] = Row;
        return {Removed, E.Slot};
    }
}
