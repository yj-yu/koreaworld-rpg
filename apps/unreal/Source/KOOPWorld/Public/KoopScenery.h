#pragma once
// Engine-independent selection for each square kilometre. Higher levels
// replace lower ones. Moving the origin must invalidate stale I/O as well
// as resident meshes, even when a player crosses the country in one tick.
#include <cmath>
#include <cstdint>

namespace KoopScenery
{
enum : int { Empty=0, Vista=1, District=2, Streets=3 };

// One catalogue anchor per stationary street model. Positive tile Z
// points south, so the north component is non-positive in each tile.
inline bool ValidDisplay(const double (&P)[5])
{
    return std::abs(P[0])<1000. && P[0]==std::trunc(P[0]) &&
           std::abs(P[1])<1000. && P[1]==std::trunc(P[1]) &&
           P[2]>-100000. && P[2]<=0. && P[3]>=0. && P[3]<100000. &&
           std::abs(P[4])<=400000.;
}

// Stop between whole sections or whole model groups. A late asset may
// take many ticks. Do not replay the last section or commit partial art.
struct UploadCursor
{
    int Section=0, Group=0;

    template<class Geometry, class Models, class OverBudget>
    bool Advance(int Sections,int Groups,bool Ready,Geometry AddSection,Models AddGroup,OverBudget Spent)
    {
        while (Section<Sections)
        {
            AddSection(Section++);
            if (Spent()) return false;
        }
        if (!Ready) return false;
        while (Group<Groups)
        {
            AddGroup(Group++);
            if (Spent()) return false;
        }
        return true;
    }
};

struct Range
{
    int Radius=1, Detail=0, Horizon=0;

    static constexpr std::int64_t Distance(int A,int B)
    {
        return A>=B ? std::int64_t(A)-B : std::int64_t(B)-A;
    }
    constexpr int Limit(int Level) const
    {
        return Level==Streets ? Radius : Level==District ? Detail : Level==Vista ? Horizon : -1;
    }
    constexpr bool Wants(int East,int South,int X,int Y,int Level,int Margin=0) const
    {
        const int L=Limit(Level);
        if (L<0 || (Level!=Streets && L==0)) return false;
        return Distance(X,East)<=L+Margin && Distance(Y,South)<=L+Margin;
    }
    constexpr bool Offer(int East,int South,int X,int Y,int Level,int Resident) const
    {
        return Wants(East,South,X,Y,Level) && (Level>Resident || !Wants(East,South,X,Y,Resident));
    }
    // A retained edge or a lower tier cannot substitute for a missing street.
    // Counts are a cheap rejection only. Scan no grid on sparse inspections.
    template<class Lookup>
    bool Covered(int East,int South,int Count,Lookup Resident) const
    {
        const int Far = Detail>Horizon ? Detail : Horizon;
        const int Reach = Radius>Far ? Radius : Far;
        const std::int64_t Width = 2LL*Reach+1;
        if (Count<Width*Width) return false;
        for (int Y=South-Reach; Y<=South+Reach; ++Y)
        for (int X=East-Reach; X<=East+Reach; ++X)
        {
            const int Needed = Wants(East,South,X,Y,Streets) ? Streets :
                               Wants(East,South,X,Y,District) ? District : Vista;
            if (Resident(X,Y)!=Needed) return false;
        }
        return true;
    }
    // Only rank cells inside the validated radius. Prioritise a complete
    // area near the eyes over a farther, partially decoded replacement.
    static constexpr std::int64_t Rank(int East,int South,int X,int Y,int Level)
    {
        const std::int64_t Dx=Distance(X,East), Dy=Distance(Y,South);
        return 4*(Dx*Dx+Dy*Dy)+Streets-Level;
    }
};

// Single reader, one current batch and at most one prefetched batch.
// Never replace a batch that is still supplying sections to the game thread.
struct ReadWindow
{
    int East=0, South=0;
    double RetryAt=0;
    bool Full=false;

    void Moved() { RetryAt=0; Full=false; }
    bool Matches(int X,int Y) const { return X==East && Y==South; }
    bool CanRead(double Now,bool InFlight,bool Staging,bool Ahead) const
    {
        return !Full && !InFlight && Now>=RetryAt && (!Staging || Ahead);
    }
    void Completed(double Now,int X,int Y,bool EmptyBatch)
    {
        // A stale miss must not delay the first lookup after a teleport.
        RetryAt = EmptyBatch && Matches(X,Y) ? Now+.12 : 0.;
    }
};
}
