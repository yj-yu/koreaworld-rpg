#pragma once

#include "KoopExpression.h"
#include "KoopHandset.h"

// GST1 is scoped to one frame. The offsets are differences between the
// source's original skin matrices and those after applying its gestures.
namespace KoopSocial
{
using KoopLive::Byte;
using KoopLive::U32;
using KoopLive::Position;
using KoopOutfit::Read;
inline constexpr U32 Limit=12,Arms=8,FingersAndArms=46;
inline constexpr U32 Stance=12,FittedStance=14;
struct Header
{
    U32 Index,Id,Revision,Moving;
    float Brow,Jaw;
};
static_assert(sizeof(Header)==24,"Unexpected gesture packing");

struct Gesture
{
    Header H{};
    const Byte* Body=nullptr;
    const Byte* Hands=nullptr;
    const Byte* Legs=nullptr;
    const Byte* FittedLegs=nullptr;
    KoopOutfit::Basis Head() const
    {
        return FittedLegs ? Read<KoopOutfit::Basis>(FittedLegs+24*FittedStance) : KoopOutfit::Basis{};
    }
    const Byte* Device=nullptr;
    // Bits 0..8 keep the original action. A nonzero bag number
    // occupies only the right hand, never a third grip.
    U32 Load() const { return (H.Moving>>9)&7u; }
    bool Reading() const { return !!(H.Moving&4096u); }
    U32 Action() const { return H.Moving&511u; }
    bool IsFlyer() const { return Action()==9u; }
    bool IsSkewer() const { return Action()==17u; }
    bool IsUmbrella() const { return Action()==33u; }
    bool IsCup() const { return Action()==129u || Action()==131u; }
    bool IsIced() const { return Action()==257u || Action()==259u; }
    bool WithPhone() const { return Action()==131u || Action()==259u; }
    bool OnlyBag() const { return Load() && Action()==1u; }
    bool TwoProps() const { return WithPhone() || (Load() && !OnlyBag()); }
    bool IsFolding() const { return Action()==65u; }
    CanopyStyle Canopy;
    // For each rig the second prop immediately follows the first.
    HandsetPose Prop(bool Fitted,bool Second=false) const
    {
        if (!Device || (Fitted && !Hands) || (Second && !TwoProps())) return {};
        const U32 Index=(Fitted ? (TwoProps()?2u:1u) : 0u)+(Second?1u:0u);
        return Read<HandsetPose>(Device+Index*sizeof(HandsetPose));
    }
    static float Value(const Byte* Data,U32 I)
    {
        return Read<std::int16_t>(Data+I*2)/4096.f;
    }
    void Apply(float (&Pose)[20*12]) const
    {
        if (Body) for (U32 I=0;I<Arms*12;++I) Pose[6*12+I]+=Value(Body,I);
        if (Legs) for (U32 I=0;I<Stance*12;++I)
            Pose[I<6*12 ? I : I+Arms*12]+=Value(Legs,I);
    }
};

struct Batch
{
    Gesture List[Limit]{};
    U32 Count=0;
    const Gesture* Find(U32 Index) const
    {
        for (U32 I=0;I<Count && List[I].H.Index<=Index;++I)
            if (List[I].H.Index==Index) return List+I;
        return nullptr;
    }
    bool Open(const Byte* Data,std::size_t Size,char Layer='1')
    {
        *this=Batch{};
        if (!Data || !Size || Size>Limit*(sizeof(Header)+24*(Arms+FingersAndArms+Stance+FittedStance)+
            sizeof(KoopOutfit::Basis)+2*sizeof(HandsetPose))) return false;
        Batch Next;
        char Required='1';
        while (Size)
        {
            if (Next.Count>=Limit || Size<sizeof(Header)) return false;
            Gesture& G=Next.List[Next.Count];
            const Header H=Read<Header>(Data);
            // The block version is the highest one used by any record.
            // A closed grip has arms but no prop.
            G.H=H;
            const bool Paper=G.IsFlyer(),Skewer=G.IsSkewer(),Rain=G.IsUmbrella(),Closed=G.IsFolding();
            const bool Drink=G.IsCup() || G.IsIced(),Bag=G.Load()!=0;
            const U32 Action=G.Action();
            if (H.Moving>=8192u || (G.Reading() && Action!=3u)) return false;
            if (G.Load()>4 || (Bag && !(G.OnlyBag() || Action==3u || Rain || (Drink && !G.WithPhone())))) return false;
            if (!H.Id || (Action && !Drink && !Paper && !Skewer && !Rain && !Closed && (!(Action&1u) || Action>7)) ||
                (H.Revision && !H.Moving) ||
                !KoopLive::Level(H.Brow) || !KoopLive::Level(H.Jaw) ||
                (Next.Count && H.Index<=Next.List[Next.Count-1].H.Index)) return false;
            ++Next.Count;
            Data+=sizeof(Header);
            Size-=sizeof(Header);
            if (!H.Moving) continue;
            const char Needs=G.Reading()?'9':Bag?'8':Drink?'7':(Rain || Closed)?'6':Skewer?'5':Paper?'4':(H.Moving&4u)?'3':(H.Moving&2u)?'2':'1';
            if (Needs>Layer) return false;
            if (Needs>Required) Required=Needs;
            const U32 Upper=24*(Arms+(H.Revision?FingersAndArms:0));
            const U32 N=Upper+((H.Moving&4u)?24*(Stance+(H.Revision?FittedStance:0)):0);
            if (Size<N) return false;
            for (U32 J=0;J<N;J+=2)
                if (std::abs(int(Read<std::int16_t>(Data+J)))>6*4096) return false;
            G.Body=Data;
            if (H.Revision) G.Hands=Data+Arms*24;
            if (H.Moving&4u)
            {
                G.Legs=Data+Upper;
                if (H.Revision)
                {
                    G.FittedLegs=G.Legs+Stance*24;
                    if (Size<N+sizeof(KoopOutfit::Basis) || !KoopOutfit::Usable(G.Head())) return false;
                    Size-=sizeof(KoopOutfit::Basis);
                    Data+=sizeof(KoopOutfit::Basis);
                }
            }
            Size-=N;
            Data+=N;
            if ((H.Moving&2u) || Paper || Skewer || Rain || Drink || Bag)
            {
                const U32 Extra=U32(sizeof(HandsetPose))*(H.Revision?2u:1u)*(G.TwoProps()?2u:1u);
                if (Size<Extra) return false;
                G.Device=Data;
                if (!G.Prop(false).Valid() || (H.Revision && !G.Prop(true).Valid())) return false;
                if (G.TwoProps() && (!G.Prop(false,true).Valid() || (H.Revision && !G.Prop(true,true).Valid()))) return false;
                Data+=Extra;
                Size-=Extra;
                if (Rain)
                {
                    if (Size<sizeof(CanopyStyle)) return false;
                    G.Canopy=Read<CanopyStyle>(Data);
                    if (!G.Canopy.Valid()) return false;
                    Data+=sizeof(CanopyStyle);
                    Size-=sizeof(CanopyStyle);
                }
            }
        }
        if (Required!=Layer) return false;
        *this=Next;
        return true;
    }
};

// The optional KWH1 belongs to one complete KWO1. Keep the four original
// garment and skin weights per affected vertex, in source coordinates.
struct Binding
{
    U32 Index;
    Position Point,Normal;
    Byte Joint[4],Weight[4];
};
struct BindingHeader
{
    char Tag[4];
    U32 Session,Revision,Body,Indices,Head,Bindings,Lips,Frowns;
};
static_assert(sizeof(Binding)==36 && sizeof(BindingHeader)==36,"Invalid hand packing");
constexpr U32 MaximumBytes=sizeof(BindingHeader)+48000*sizeof(Binding)+
    2*KoopExpression::MaximumVertices*sizeof(KoopExpression::Delta);

class Fit
{
    BindingHeader H{};
    const Byte *Skin=nullptr,*Jaw=nullptr;
    // KWH2 keeps one binding per vertex. Ordinary conversations still
    // visit only the shoulder, arm and hand vertices.
    std::vector<U32> Upper;
public:
    bool Open(const Byte* Data,std::size_t Size,const KoopOutfit::View& V,U32 Session,
        const KoopExpression::View& Curves)
    {
        *this=Fit{};
        if (!Data || !Session || Size<sizeof(H) || Size>MaximumBytes ||
            (!KoopLive::Setup(Data,Size,"KWH1") && !KoopLive::Setup(Data,Size,"KWH2"))) return false;
        const auto B=Read<BindingHeader>(Data);
        const bool Full=B.Tag[3]=='2';
        if (!B.Revision || B.Session!=Session || B.Revision!=V.Revision() ||
            B.Body!=V.Vertices(false) || B.Indices!=V.Indices(false) || B.Head>V.Vertices(true) ||
            B.Head>KoopExpression::MaximumVertices || !B.Bindings || B.Bindings>B.Body ||
            B.Lips>B.Head || B.Frowns>B.Head ||
            Size!=sizeof(H)+B.Bindings*sizeof(Binding)+(B.Lips+B.Frowns)*sizeof(KoopExpression::Delta)) return false;
        const Byte* Rows=Data+sizeof(H);
        U32 Last=0;
        for (U32 I=0;I<B.Bindings;++I)
        {
            const auto R=Read<Binding>(Rows+I*sizeof(Binding));
            if (R.Index>=B.Body || (I && R.Index<=Last) || !KoopOutfit::Within(R.Point,4) ||
                !KoopOutfit::Within(R.Normal,1.01f)) return false;
            Last=R.Index;
            U32 Sum=0;
            bool Arm=false;
            for (U32 J=0;J<4;++J)
            {
                if (R.Joint[J]>=FingersAndArms+(Full?FittedStance:0)) return false;
                if (R.Joint[J]<FingersAndArms && R.Weight[J]) Arm=true;
                Sum+=R.Weight[J];
            }
            if (!Sum || Sum>256) return false;
            if (Full && Arm) Upper.push_back(I);
        }
        const Byte* Changes=Rows+B.Bindings*sizeof(Binding);
        for (U32 I=0;I<B.Lips+B.Frowns;++I)
        {
            const auto D=Read<KoopExpression::Delta>(Changes+I*sizeof(KoopExpression::Delta));
            if (D.Index>=B.Head || (I && I!=B.Lips && D.Index<=Last) || !KoopOutfit::Within(D.Point,4) ||
                !KoopOutfit::Within(D.Normal,4)) return false;
            Last=D.Index;
        }
        H=B;
        Skin=Rows;
        // The arms still work if the optional moving portrait was missing.
        if (B.Head==Curves.Vertices()) Jaw=Changes;
        return true;
    }
    template<class Callback> void Express(float Open,float Frown,Callback Emit) const
    {
        if (!Jaw) return;
        if (Open) for (U32 I=0;I<H.Lips;++I)
            Emit(Read<KoopExpression::Delta>(Jaw+I*sizeof(KoopExpression::Delta)),Open);
        if (Frown) for (U32 I=H.Lips;I<H.Lips+H.Frowns;++I)
            Emit(Read<KoopExpression::Delta>(Jaw+I*sizeof(KoopExpression::Delta)),Frown);
    }
    bool Supports(const Gesture* G) const
    {
        return Skin && G && G->Hands && G->H.Revision==H.Revision &&
            (!G->FittedLegs || H.Tag[3]=='2');
    }
    template<class Callback> void Move(const Gesture* G,Callback Emit) const
    {
        if (!Supports(G)) return;
        float Matrices[(FingersAndArms+FittedStance)*12]{};
        for (U32 J=0;J<FingersAndArms*12;++J) Matrices[J]=Gesture::Value(G->Hands,J);
        if (G->FittedLegs) for (U32 J=0;J<FittedStance*12;++J)
            Matrices[FingersAndArms*12+J]=Gesture::Value(G->FittedLegs,J);
        const bool Partial=H.Tag[3]=='2' && !G->FittedLegs;
        const U32 Count=Partial ? U32(Upper.size()) : H.Bindings;
        for (U32 I=0;I<Count;++I)
        {
            const auto V=Read<Binding>(Skin+(Partial?Upper[I]:I)*sizeof(Binding));
            float P[3]{},N[3]{};
            for (U32 K=0;K<4;++K) if (V.Weight[K])
            {
                const auto* M=Matrices+12*V.Joint[K];
                const float W=V.Weight[K]/255.f;
                for (U32 J=0;J<3;++J,M+=4)
                {
                    P[J]+=W*(V.Point.X*M[0]+V.Point.Y*M[1]+V.Point.Z*M[2]+M[3]);
                    N[J]+=W*(V.Normal.X*M[0]+V.Normal.Y*M[1]+V.Normal.Z*M[2]);
                }
            }
            Emit(V.Index,Position{-100*P[2],100*P[0],100*P[1]},Position{-N[2],N[0],N[1]});
        }
    }
};
}
