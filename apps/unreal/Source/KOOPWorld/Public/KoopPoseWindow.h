#pragma once
#include "KoopCompactOutfit.h"
#include <atomic>

namespace KoopOutfit
{
// A crossfade can read two pairs of rows. The fifth and sixth slots are
// independent of the current sample, including while one job is queued.
struct RowRequest
{
    U32 A=16,B=17,C=Poses,D=Poses;
    bool Valid() const
    {
        return A<Poses && B<Poses && ((C==Poses && D==Poses) || (C<Poses && D<Poses));
    }
};
struct RowSample
{
    const Vertex *A=nullptr,*B=nullptr,*C=nullptr,*D=nullptr;
    U32 Missing=0;
};

class PoseWindow
{
    static constexpr U32 Slots=6;
    struct Slot
    {
        std::vector<Vertex> Points;
        U32 Index=Poses;
    };
    Compact Skin;
    Slot Pool[Slots];
    U32 Pinned=0,Next=0,Pending=Slots,Reserved=Poses;
    bool Ready=false;
    std::atomic<bool> Complete{false},Skip{false};

    U32 Find(U32 Row) const
    {
        for (U32 I=0;I<Slots;++I) if (Pool[I].Index==Row) return I;
        return Slots;
    }
    U32 Claim(U32 Protected)
    {
        for (U32 Pass=0;Pass<Slots;++Pass)
        {
            const U32 I=Next;
            Next=(Next+1)%Slots;
            if (I!=Pending && !(Protected&(1u<<I))) return I;
        }
        return Slots;
    }
    void Bake(U32 I,U32 Row)
    {
        const auto* Mat=Skin.Matrices.data()+Row*Skin.Joints;
        auto* Out=Pool[I].Points.data();
        for (const auto& V:Skin.Rest) *Out++=Compact::Place(V,Mat);
    }
    void Receive()
    {
        // The worker owns only the reserved point buffer. A missed
        // deadline can cost one synchronous row, never a game-thread wait.
        if (Pending!=Slots && Complete.load(std::memory_order_acquire))
        {
            if (!Skip.load(std::memory_order_relaxed) && Find(Reserved)==Slots) Pool[Pending].Index=Reserved;
            Skip.store(false,std::memory_order_relaxed);
            Pending=Slots;
            Complete.store(false,std::memory_order_relaxed);
        }
    }
    static U32 Ahead(U32 Row,U32 Steps) { return (Row&~15u)+((Row+Steps)&15u); }

public:
    // A valid but unusually small rig can cost less in the full layout.
    // Full is the validated capacity from Compact::Capacity. Count the
    // encoded bytes, copied bind and matrices, and all six decoded rows.
    static bool Fits(const Header& H,std::size_t Size,U32 Full)
    {
        const std::size_t Rows=Poses*(sizeof(Basis)+H.Body*sizeof(Vertex));
        if (Full<Rows || Size<Full-Rows || Size>=Full) return false;
        const auto Scratch=Size-(Full-Rows);
        return Size+Scratch+sizeof(PoseWindow)+Slots*H.Body*sizeof(Vertex)<Full;
    }
    U32 Expanded() const { return Ready ? Skin.Expanded() : 0; }
    std::size_t Bytes() const
    {
        // Include the object and its vector capacities. The inline head
        // matrices are already counted in sizeof(*this).
        auto Result=sizeof(*this)+Skin.Scratch()-sizeof(Skin.Head);
        for (const auto& S:Pool) Result+=sizeof(Vertex)*S.Points.capacity();
        return Result;
    }
    Basis Transform(U32 Row) const { return Ready && Row<Poses ? Skin.Head[Row] : Basis{}; }
    // Only during construction of the neutral garment on the worker.
    const Vertex* Neutral() const { return Ready && Pool[0].Index==16 ? Pool[0].Points.data() : nullptr; }

    // Open a fresh window once per verified outfit, off the game thread.
    // Validate all 48 rows as before, retaining only the first sample and
    // its neighbours. Any invalid pose rejects the complete wardrobe.
    bool Open(const Byte* Data,std::size_t Size,U32 Session,U32 Revision,View& Surface,RowRequest First)
    {
        Surface=View{};
        if (!First.Valid() || Skin.Expanded() || !Skin.Open(Data,Size,Session,Revision)) return false;
        View Base;
        if (!Base.BindSurface(Data,Read<Header>(Data))) return false;
        for (auto& S:Pool) S.Points.resize(Skin.Rest.size());
        U32 Count=0;
        for (auto I:{16u,First.A,First.B,First.C,First.D,Ahead(First.B,1),Ahead(First.B,2),Ahead(First.B,3),Ahead(First.B,4)})
            if (I<Poses && Count<Slots && Find(I)==Slots) Pool[Count++].Index=I;
        for (U32 I=0;I<Poses;++I)
        {
            const auto* Mat=Skin.Matrices.data()+I*Skin.Joints;
            const U32 Keep=Find(I);
            auto* Out=Keep<Slots ? Pool[Keep].Points.data() : nullptr;
            for (const auto& V:Skin.Rest)
            {
                const auto P=Compact::Place(V,Mat);
                if (!Usable(P)) return false;
                if (Out) *Out++=P;
            }
        }
        Surface=Base;
        Ready=true;
        return true;
    }

    RowSample Sample(RowRequest Rows)
    {
        Receive();
        RowSample Out;
        if (!Rows.Valid() || !Ready) return Out;
        Pinned=0;
        for (auto Row:{Rows.A,Rows.B,Rows.C,Rows.D})
            if (Row<Poses)
            {
                const U32 I=Find(Row);
                if (I<Slots) Pinned|=1u<<I;
            }
        auto Get=[&](U32 Row)->const Vertex*
        {
            if (Row==Poses) return nullptr;
            U32 I=Find(Row);
            if (I==Slots)
            {
                // A late prediction already needed on this tick becomes
                // a synchronous miss. Cancel queued speculative work.
                if (Pending!=Slots && Row==Reserved) Skip.store(true,std::memory_order_relaxed);
                I=Claim(Pinned);
                if (I==Slots) return nullptr;
                Bake(I,Row);
                Pool[I].Index=Row;
                Pinned|=1u<<I;
                ++Out.Missing;
            }
            return Pool[I].Points.data();
        };
        Out.A=Get(Rows.A); Out.B=Get(Rows.B); Out.C=Get(Rows.C); Out.D=Get(Rows.D);
        return Out;
    }

    // Call on the consumer after Sample and retain this window until
    // Run() completes. Never capture the component, outfit or actor.
    bool Predict(RowRequest Rows)
    {
        if (!Rows.Valid() || !Ready || Pending!=Slots) return false;
        U32 Protected=Pinned;
        for (U32 Step=1;Step<=2;++Step)
        {
            const U32 Row=Ahead(Rows.B,Step);
            const U32 Already=Find(Row);
            if (Already!=Slots) { Protected|=1u<<Already; continue; }
            Reserved=Row;
            Pending=Claim(Protected);
            if (Pending==Slots) return false;
            Pool[Pending].Index=Poses;
            return true;
        }
        return false;
    }
    void Run()
    {
        if (!Skip.load(std::memory_order_relaxed)) Bake(Pending,Reserved);
        Complete.store(true,std::memory_order_release);
    }
};
}
