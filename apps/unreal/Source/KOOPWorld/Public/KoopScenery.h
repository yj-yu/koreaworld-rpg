#pragma once
// Engine-independent selection for each square kilometre. Higher levels
// replace lower ones. Moving the origin must invalidate stale I/O as well
// as resident meshes, even when a player crosses the country in one tick.
#include <cmath>
#include <cstdint>
#include <vector>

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

// Package I/O and the editor's background mesh build are independent.
// Give a busy mesh one more stream update by default. A slow or stalled
// compiler must not indefinitely delay an otherwise usable tile.
struct CompileBudget
{
    int Deferred=0;
    double Started=0.;
    bool Finished=false;

    bool Ready(bool Busy,int Limit,double Now)
    {
        if (Finished) return true;
        if (Busy && Deferred<Limit && Deferred<2 && (!Deferred || Now-Started<.033))
        {
            if (!Deferred) Started=Now;
            ++Deferred;
            return false;
        }
        Finished=true;
        return true;
    }
};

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

// Existing ground stays live until an entire street tile is ready. Limit
// extra updates even if a single indivisible scene proxy is expensive.
struct Registration
{
    enum class Result { Pending, Ready, Failed };
    struct Part
    {
        int Count=0;
        float Bounds=1.f;
        std::vector<int> Visible;
    };
    std::vector<Part> Parts;
    int Deferrals=0;
    double Started=0.;

    static bool Eligible(double BudgetMs,int Target,int Resident,bool Central,bool Inspect,int Components)
    {
        return BudgetMs>0. && Target==Streets && (Resident==District || Resident==Vista) &&
            !Central && !Inspect && Components>1;
    }

    // The root is first. Owners, materials, sections and component order
    // stay fixed from the end of UploadCursor until commit or cancellation.
    template<class Lookup,class Clock>
    Result Advance(int Count,double BudgetMs,double Until,Lookup Get,Clock Now)
    {
        const double Start=Now();
        if (Parts.empty()) Started=Start;
        const bool Slice=BudgetMs>0. && Deferrals<4 && Start-Started<.100;
        while (int(Parts.size())<Count)
        {
            auto* Mesh=Get(int(Parts.size()));
            if (!Mesh || Mesh->IsRegistered() || Mesh->GetNumSections()<=0) return Result::Failed;
            auto& Item=Parts.emplace_back();
            Item.Count=Mesh->GetNumSections();
            Item.Bounds=Mesh->BoundsScale;
            // UE 5.9 copies bSectionVisible into the proxy. Both dynamic
            // raster and ray tracing skip sections with this bit clear.
            for (int I=0;I<Item.Count;++I)
                if (Mesh->IsMeshSectionVisible(I))
                {
                    Item.Visible.push_back(I);
                    Mesh->SetMeshSectionVisible(I,false);
                }
            // Restore exact bounds on reveal. This creates a real bounds
            // update to invalidate cached shadows even on a stationary tile.
            Mesh->SetBoundsScale(Item.Bounds*1.001f);
            Mesh->RegisterComponent();
            if (!Mesh->IsRegistered()) return Result::Failed;
            const double End=Now();
            if (Slice && (End>=Until || (End-Start)*1000.>=BudgetMs))
            {
                ++Deferrals;
                return Result::Pending;
            }
        }
        // Validate the entire set before queueing even one reveal. A weak
        // reference that disappeared must never remove the previous city.
        if (int(Parts.size())!=Count) return Result::Failed;
        for (int I=0;I<Count;++I)
        {
            const auto* Mesh=Get(I);
            if (!Mesh || !Mesh->IsRegistered() || !Mesh->GetSceneProxy() ||
                Mesh->GetNumSections()!=Parts[I].Count) return Result::Failed;
            for (int J=0;J<Parts[I].Count;++J)
                if (Mesh->IsMeshSectionVisible(J)) return Result::Failed;
        }
        return Result::Ready;
    }

    template<class Lookup>
    void Reveal(Lookup Get) const
    {
        for (int I=0;I<int(Parts.size());++I)
        {
            auto* Mesh=Get(I);
            for (int J:Parts[I].Visible) Mesh->SetMeshSectionVisible(J,true);
            Mesh->SetBoundsScale(Parts[I].Bounds);
            Mesh->InvalidateLumenSurfaceCache();
        }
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
