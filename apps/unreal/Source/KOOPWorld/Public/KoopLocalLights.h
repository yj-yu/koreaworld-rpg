#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstddef>
#include <cstdint>
#include <vector>

// Game-thread bookkeeping, independent of UE components. Only the identity
// is quantized. The renderer keeps the original transform and light output.
namespace KoopLocalLights
{
using Anchor = std::array<std::int32_t,4>;
enum class Fixture { Road, Alley, Canopy, Campus, Onsong };
inline Anchor StreetKey(double North, double East, double Up, int TileEast, int TileSouth, Fixture Kind)
{
    // Round after rebasing. A half-centimetre must not change identity
    // when the local coordinate changes sign at a tile boundary.
    return {std::int32_t(std::lround(North-TileSouth*100000.)),
            std::int32_t(std::lround(East+TileEast*100000.)),
            std::int32_t(std::lround(Up)), std::int32_t(Kind)};
}

struct Range
{
    double Enter, Leave;
};
constexpr Range Streets{4500.,5100.}, Traffic{2500.,2900.}; // cm from the player

// One slot per fixture or per complete vehicle. Reserve *all* continuing
// owners before recycling a slot, even when a new owner sorts first.
template<class Key>
class Pool
{
public:
    struct Binding
    {
        Key Id;
        double Distance2;
        int Source, Slot;
        bool Eligible, Shadow;
    };

    void Add(Key Id, double Distance2, int Source, bool Eligible = true)
    {
        if (Distance2 >= 0 && std::isfinite(Distance2))
            Pending.push_back({Id, Distance2, Source, -1, Eligible, false});
    }

    // Snapshot of the last finished pass. No traversal in a render tick.
    int VisibleCount() const { return int(Active.size()); }
    int ShadowCount() const { return int(Candidates.size()); }

    template<class Retire>
    const std::vector<Binding>& Finish(int Limit, Range Radius, Retire Hide)
    {
        if (Pending.empty() && Active.empty()) return Active;
        std::sort(Pending.begin(), Pending.end(), [](const Binding& A, const Binding& B)
        {
            if (A.Id != B.Id) return A.Id < B.Id;
            if (A.Distance2 != B.Distance2) return A.Distance2 < B.Distance2;
            return A.Source < B.Source;
        });
        Pending.erase(std::unique(Pending.begin(), Pending.end(), [](const Binding& A, const Binding& B)
        {
            return A.Id == B.Id;
        }), Pending.end());

        if (Used.size() < Pending.size()) Used.resize(Pending.size());
        std::fill(Used.begin(), Used.end(), 0);
        Candidates.clear();
        auto Old = Active.begin();
        for (auto& Row : Pending)
        {
            while (Old != Active.end() && Old->Id < Row.Id) ++Old;
            const bool Keep = Old != Active.end() && Old->Id == Row.Id;
            if (Keep)
            {
                Row.Slot = Old->Slot;
                Used[Row.Slot] = 1;
            }
            const bool Lit = Keep && Old->Shadow;
            const double Reach = Lit ? Radius.Leave : Radius.Enter;
            if (Limit > 0 && Row.Eligible && Row.Distance2 < Reach*Reach)
            {
                // A challenger needs a 10% distance advantage to displace
                // the last shadow at a busy intersection.
                Candidates.push_back({Row.Distance2 * (Lit ? .81 : 1.), &Row});
            }
        }
        if (Limit > 0 && Candidates.size() > std::size_t(Limit))
        {
            std::partial_sort(Candidates.begin(), Candidates.begin()+Limit, Candidates.end(),
                [](const Candidate& A, const Candidate& B)
                {
                    if (A.Score != B.Score) return A.Score < B.Score;
                    return A.Row->Id < B.Row->Id;
                });
            Candidates.resize(Limit);
        }
        for (const auto& Pick : Candidates) Pick.Row->Shadow = true;

        int Free = 0;
        for (auto& Row : Pending)
        {
            if (Row.Slot >= 0) continue;
            while (Used[Free]) ++Free;
            Row.Slot = Free;
            Used[Free++] = 1;
        }
        for (const auto& Row : Active) if (!Used[Row.Slot]) Hide(Row.Slot);
        Active.swap(Pending);
        Pending.clear();
        return Active;
    }

private:
    struct Candidate { double Score; Binding* Row; };
    std::vector<Binding> Active, Pending;
    std::vector<Candidate> Candidates;
    std::vector<unsigned char> Used;
};
}
