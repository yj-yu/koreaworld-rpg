#pragma once

#include "KoopCrowd.h"
#include "KoopPalette.h"
#include <algorithm>

// Use the same procedural eyes, mouth, mask, glasses and material classes
// as npc-geo.js. No references to a specific citizen in this table.
namespace KoopCrowd
{
using KoopLayers::Face;
inline constexpr U32 FaceBudget=2*1024*1024;

// KGC1 UV1 is optional. A negative integer identifies the same finish as
// the fitted KWP1 palette. Old data has two zeroes. KGF1 uses positive
// expression tags and a separate dye class, independent of that finish.
inline bool TaggedSurface(float Tag)
{
    return Tag<=-1.f && Tag>=-float(KoopPalette::Surface::Count) && Tag==std::floor(Tag);
}

// Cloth in the street mesh stores the folds in RGB. Its occlusion byte is
// normally white. Measure the two garments independently before a solid
// wardrobe colour replaces them. Keep the original paint for undyed actors.
inline void ClothingShade(Rig& R,U32 Base)
{
    float Sum[2]{};
    U32 Count[2]{};
    float HairSum=0;
    U32 HairCount=0;
    const auto HairTag=-1.f-float(KoopPalette::Surface::Hair);
    auto Light=[](const Vertex& V)
    {
        return .2126f*V.Colour[0]+.7152f*V.Colour[1]+.0722f*V.Colour[2];
    };
    for (U32 I=0;I<Base;++I)
    {
        const Vertex& V=R.Rest[I];
        const U32 Kind=U32(V.Tags[1]);
        if (Kind==2 && V.Tags[0]==HairTag)
        {
            HairSum+=V.Colour[3];
            ++HairCount;
        }
        if ((Kind!=3 && Kind!=4) || !TaggedSurface(V.Tags[0])) continue;
        Sum[Kind-3]+=Light(V);
        ++Count[Kind-3];
    }
    R.HairMean=HairCount ? HairSum/float(HairCount) : 1.f;
    for (U32 I=0;I<Base;++I)
    {
        auto& V=R.Rest[I];
        const U32 Kind=U32(V.Tags[1]);
        if ((Kind!=3 && Kind!=4) || !TaggedSurface(V.Tags[0])) continue;
        if (Sum[Kind-3]<=.0001f) continue;
        const float Ratio=Light(V)*float(Count[Kind-3])/Sum[Kind-3];
        if (Ratio<1) V.Colour[3]*=.35f+.65f*Ratio;
    }
}

inline bool AddFaces(const Collection& Source,const Byte* P,std::size_t Size,Collection& Output)
{
    if (!Source.Session || Size<16 || Size>FaceBudget || !KoopLive::Setup(P,Size,"KGF1")) return false;
    U32 Header[4];
    std::memcpy(Header,P,sizeof(Header));
    if (Header[1]!=Source.Session || !Header[2] || Header[2]!=Source.Rigs.size() || Header[3]) return false;
    // A rejected enhancement must leave both the last good table and
    // the default unadorned rigs intact. Never cast an unaligned record.
    Collection Result=Source;
    std::size_t At=16;
    for (U32 K=0;K<Header[2];++K)
    {
        Rig& R=Result.Rigs[K];
        if (R.Detailed || Size-At<56 || std::memcmp(P+At,R.Name,32)) return false;
        U32 Counts[3];
        float Pivot[3];
        std::memcpy(Counts,P+At+32,sizeof(Counts));
        std::memcpy(Pivot,P+At+44,sizeof(Pivot));
        At+=56;
        const U32 Base=Counts[0],N=Counts[1],M=Counts[2];
        if (Base!=R.Rest.size() || !N || N>2048 || !M || M>12288 || M%3 ||
            Size-At<28*N+4*M+N+Base) return false;
        for (const float V:Pivot) if (!(V>=-3.5f && V<=3.5f)) return false;
        R.HeadX=Pivot[0]*100;
        R.HeadZ=Pivot[1]*100;
        R.Waist=Pivot[2]*100;
        R.Look.Read(R.Rows,Pivot[0],Pivot[1]);
        R.ShortCuff=K==3 || K==4 || K>5;
        R.AllowTint=K!=4 && K!=7;
        R.Detailed=true;
        R.Rest.reserve(Base+N);
        for (U32 I=0;I<N;++I)
        {
            float V[7];
            std::memcpy(V,P+At,sizeof(V));
            At+=sizeof(V);
            if (!(V[6]==1 || V[6]==1.001f || (V[6]>=10 && V[6]<=13.5f) ||
                (V[6]>=20 && V[6]<=26 && V[6]==std::floor(V[6])))) return false;
            Vertex A{};
            for (int J=0;J<3;++J)
            {
                if (!(V[J]>=-3.5f && V[J]<=3.5f) || !KoopLive::Level(V[J+3])) return false;
                A.Colour[J]=V[J+3];
            }
            A.Colour[3]=1;
            A.P[0]=-100*V[2]; A.P[1]=100*V[0]; A.P[2]=100*V[1];
            A.N[0]=-1;
            A.UV[0]=5*256+5; A.UV[1]=1;
            A.Tags[0]=V[6];
            R.Rest.push_back(A);
        }
        R.Triangles.reserve(R.Triangles.size()+M);
        for (U32 I=0;I<M;++I)
        {
            U32 J;
            std::memcpy(&J,P+At,4);
            if (J>=N) return false;
            R.Triangles.push_back(J+Base);
            At+=4;
        }
        for (U32 I=0;I<Base+N;++I)
        {
            const Byte Class=P[At++];
            // drawn brows take the colour of the hair
            if (I<Base ? Class>4 : (Class && Class!=2 && (Class<5 || Class>8))) return false;
            if (I<Base)
            {
                auto& V=R.Rest[I];
                FaceDelta Move;
                if (!Class && Move.Read(I,V)) R.Expressions.push_back(Move);
                FingerDelta Finger;
                if (!Class && Finger.Read(I,V))
                    ((U32(V.UV[0])>>8)==9 ? R.LeftGrip : R.RightGrip).push_back(Finger);
                if (TaggedSurface(V.Tags[0]) && KoopLive::Level(V.Tags[1]))
                    V.Colour[3]=V.Tags[1]; // retain source occlusion under a new dye
                else V.Tags[0]=0;
            }
            R.Rest[I].Tags[1]=float(Class);
        }
        ClothingShade(R,Base);
    }
    if (At!=Size) return false;
    Output=std::move(Result);
    return true;
}

enum Wardrobe : U32 { Glasses=1,Ivory=2,Bare=4,FaceMask=8,Sleeves=16,Winter=32,Midseason=64 };
inline bool Hidden(const Vertex& V,const Face& F)
{
    const auto Joint=U32(V.UV[0]);
    const U32 K=U32(V.Tags[1]);
    // Opaque masks cover the animated mouth and cheek decals. Do not
    // let a smile or frown protrude through cloth on the lower face.
    return ((F.Flags&FaceMask) && (V.Tags[0]>15 || K==6)) ||
        (K==7 && !(F.Flags&Glasses)) || (K==8 && !(F.Flags&FaceMask)) ||
        (K==0 && (F.Flags&Bare) && (Joint==3*257 || Joint==13*257));
}

inline bool Arm(U32 J) { return J==7 || J==8 || J==11 || J==12; }
inline bool Sleeve(const Rig& R,const Vertex& V,const Face& F)
{
    const auto Joint=U32(V.UV[0]);
    const U32 A=Joint>>8,B=Joint&255;
    return V.Tags[1]==1 && (F.Flags&Sleeves) &&
        (Arm(A) || (R.ShortCuff && (A==9 || A==13) && B+1==A));
}
inline void Tint(const Rig& R,const Vertex& V,const Face& F,float* Out)
{
    const auto K=U32(V.Tags[1]),J=U32(V.UV[0])>>8;
    if (!F.Skin || !K || K>=7)
    {
        const bool Yellow=V.Colour[0]>=.55f && V.Colour[1]>=.4f && V.Colour[2]<=.08f;
        const bool Recolour=F.Top && R.AllowTint && !Yellow && U32(V.UV[0])!=771 &&
            J!=4 && J!=5 && J!=9 && J!=13 && J!=16 && J!=19;
        for (int I=0;I<3;++I)
            Out[I]=V.Colour[I]*(Recolour ? float((F.Top>>(16-I*8))&255)/255.f : 1.f);
        return;
    }
    const bool Long=Sleeve(R,V,F);
    const bool Shirt=Long || K==3;
    const U32 Packed=Shirt ? F.Top : K==2 ? F.Hair : K==4 ? F.Legs : F.Skin;
    for (int I=0;I<3;++I) Out[I]=float((Packed>>(16-I*8))&255)/255.f;
    if (Shirt && (F.Flags&Ivory) && (Long || Arm(J)))
        { Out[0]=.94f; Out[1]=.86f; Out[2]=.68f; }
    else if (K==1 && (J==14 || J==15 || J==17 || J==18) && (F.Flags&Winter))
        { Out[0]=.012f; Out[1]=.012f; Out[2]=.015f; }
    else if (K==5 || K==6)
        { Out[0]=Out[0]*.7f+.29f; Out[1]=Out[1]*.7f+.1f; Out[2]=Out[2]*.7f+.11f; }
}

// FAC1 holds the display palette of avatar/look.js. The head already
// includes the lighting correction of people/wardrobe.js and the painted
// features. Transfer only the actor's colour difference, once per change
// of clothes. Reference is the linear byte triple for Lab(62.7+SHOW_L,
// 11.6,17.8). The gain approximates the relative skinTone() response
// across the source skin range without converting per-vertex Lab.
struct Complexion
{
    bool Active=false;
    float Gain[3]{1.f,1.f,1.f};
    explicit Complexion(const Face& F,bool Enabled=true) : Active(Enabled && F.Skin!=0)
    {
        if (!Active) return;
        constexpr float Reference[3]{186.f,118.f,86.f};
        for (int I=0;I<3;++I)
        {
            const float Channel=float((F.Skin>>(16-I*8))&255);
            Gain[I]=std::clamp(1.f+.84f*(Channel/Reference[I]-1.f),.55f,1.55f);
        }
    }
};

// Never replace an undyed, painted feature with the shirt colour. The
// KGC rig already contains the authored skin, lip, iris and brow colours.
struct Pigment
{
    using Finish=KoopPalette::Surface;
    Finish Kind=Finish::Base;
    float Linear[3]{};
    float Roughness=.72f;

    Pigment(const Rig& R,const Vertex& V,const Face& F) : Pigment(R,V,F,Complexion(F)) {}
    Pigment(const Rig& R,const Vertex& V,const Face& F,const Complexion& Tone)
    {
        const bool Label=TaggedSurface(V.Tags[0]);
        if (Label) Kind=Finish(U32(-V.Tags[0])-1);
        if (!R.Detailed)
        {
            for (int I=0;I<3;++I) Linear[I]=V.Colour[I];
            return;
        }
        const U32 Dye=U32(V.Tags[1]),Joint=U32(V.UV[0])>>8;
        const bool Covered=Sleeve(R,V,F) || (Dye==1 && (F.Flags&Winter) &&
            (Joint==14 || Joint==15 || Joint==17 || Joint==18));
        if (Covered || Dye==3 || Dye==4 || Dye==8) Kind=Finish::Fabric;
        else if (Dye==7) Kind=Finish::Metal;
        else if (V.Tags[0]>15) Kind=Finish::Lips;
        else if (V.Tags[0]>5) Kind=Finish::Eyes;
        else if (Dye==2) Kind=Finish::Hair;
        else if (Dye==1 || Dye==5 || Dye==6) Kind=Finish::Skin;
        if (Kind==Finish::Fabric) Roughness=Dye==8 ? .84f : .76f;
        if (Kind==Finish::Metal) Roughness=.31f;
        Tint(R,V,F,Linear);
        if (Label && Tone.Active && Kind==Finish::Skin && Dye<=1)
        {
            // The source skin already carries cheek, wrist and arm shade.
            // Keep sleeves and tights under the existing fabric path.
            for (int I=0;I<3;++I) Linear[I]=std::min(1.f,V.Colour[I]*Tone.Gain[I]);
            return;
        }
        if (Label && Tone.Active && Kind==Finish::Hair && Dye==2)
        {
            // Recover contrast lost when averaging locks over the shell.
            // A legacy uniform shell retains the actor's exact dye.
            const float Light=std::clamp(1.f+3.6f*(V.Colour[3]-R.HairMean),.64f,1.36f);
            for (float& C:Linear) C=std::min(1.f,C*Light);
        }
        if (Label && F.Skin && (Dye==1 || Dye==3 || Dye==4))
            for (float& C:Linear) C*=V.Colour[3];
    }
};

// Evaluate facial motion once per actor. Blink timing stays with the
// session-local actor through changes of instance slot and render distance.
struct Expression
{
    struct Rotation
    {
        float C=1,S=0;
        void Set(float Angle) { C=std::cos(Angle); S=std::sin(Angle); }
    };
    Rotation Head,Spine[4];
    bool Turned=false;
    float Openness=1,Gaze=0,Bend=0,Lid=0,Sink=0,Joy=0;
    static float Fract(float X) { return X-std::floor(X); }
    static float Close(float X,float W)
    {
        X=std::abs(X)/W;
        return X>=1 ? 0 : 1-X*X*(3-2*X);
    }
    Expression(const Face& F,U32 Id)
    {
        Head.Set(F.Yaw);
        Bend=F.Posture<.5f ? -F.Posture*.14f : (F.Posture-.5f)*.44f;
        Spine[1].Set(.5f*Bend); Spine[2].Set(Bend); Spine[3].Set(1.25f*Bend);
        const float Seed=float((Id*2654435761u)>>8)/16777216.f;
        const float Period=2.6f+Seed*3.4f,T=F.Time/Period+Seed,When=Fract(T)*Period;
        float Blink=Close(When-.08f,.075f);
        if (Fract(std::floor(T)*.618f+Seed)>=.72f)
        {
            const float DoubleClose=Close(When-.32f,.06f);
            if (DoubleClose>Blink) Blink=DoubleClose;
        }
        Openness=1-.92f*Blink;
        Joy=std::max(0.f,F.Smile);
        Lid=std::clamp(Blink+.105f*Joy*(1.f-Blink),0.f,1.f);
        Sink=std::max(0.f,2.f*Lid-1.f);
        // Small saccades between glances, as in npc-geo.js.
        // Ease through centre. A tiny change in the sign of the head
        // angle must not move the pupils from one side to the other.
        const float Idle=(Fract(std::sin(std::floor(F.Time/(1.3f+Seed*1.7f))*7.13f+Seed*31)*4375)-.5f)*.4f;
        const float Focus=Close(F.Yaw,.32f);
        Gaze=Idle*Focus+(F.Yaw>0 ? .45f : -.45f)*(1-Focus);
    }
    static U32 Group(U32 Joint)
    {
        if (Joint==1) return 1;
        if (Joint==4 || Joint==5) return 3;
        return Joint>1 && Joint<14 ? 2 : 0;
    }
    Vertex Skin(const Rig& R,const Vertex& Input,const Pose& P,U32 Row,const Gait& G,const Face& F,
        const FaceDelta* Move=nullptr) const
    {
        Vertex V=Input;
        if (Move) Move->Apply(V,Lid,Sink,Gaze,Joy);
        const auto Packed=U32(V.UV[0]);
        const U32 A=Packed>>8,B=Packed&255;
        const float Weight=V.UV[1];
        const float Tag=V.Tags[0];
        if (Tag>15)
        {
            const float X=(Tag-23)/3;
            V.P[2]+=F.Smile*.75f*(X*X-.35f);
        }
        else if (Tag>5)
        {
            const float LidCentre=(Tag-10)*100;
            V.P[2]=LidCentre+(V.P[2]-LidCentre)*Openness;
            V.P[1]+=Gaze;
        }
        else if ((F.Flags&(Winter|Midseason)) && (V.Tags[1]==3 || Sleeve(R,V,F)))
        {
            const float Volume=(F.Flags&Winter) ? 2.2f : .6f;
            for (int I=0;I<3;++I) V.P[I]+=V.N[I]*Volume;
        }
        if (!Turned && (A==5 || B==5))
        {
            const float W=A==5 ? Weight : 1-Weight;
            Rotation Y=Head;
            if (W!=1) Y.Set(F.Yaw*W);
            const float X=V.P[1]-R.HeadX,Z=-V.P[0]-R.HeadZ;
            V.P[1]=R.HeadX+X*Y.C+Z*Y.S;
            V.P[0]=-R.HeadZ+X*Y.S-Z*Y.C;
            const float NX=V.N[1],NZ=-V.N[0];
            V.N[1]=NX*Y.C+NZ*Y.S;
            V.N[0]=NX*Y.S-NZ*Y.C;
        }
        // bM skips the secondary matrix at a primary weight of .999.
        // Keep the original weight for the neck and spine rotations.
        if (Weight>=.999f) V.UV[1]=1;
        V=R.Skin(V,P,Row,G);
        const U32 K=Group(A),L=Group(B);
        if (Bend && (K || L))
        {
            Rotation Q=Spine[K];
            if (K!=L)
            {
                constexpr float Scale[]={0,.5f,1,1.25f};
                Q.Set(Bend*(Weight*Scale[K]+(1-Weight)*Scale[L]));
            }
            const float Y=V.P[2]-R.Waist,Z=-V.P[0]-R.HeadZ;
            V.P[2]=R.Waist+Y*Q.C-Z*Q.S;
            V.P[0]=-R.HeadZ-Y*Q.S-Z*Q.C;
            const float NY=V.N[2],NZ=-V.N[0];
            V.N[2]=NY*Q.C-NZ*Q.S;
            V.N[0]=-NY*Q.S-NZ*Q.C;
        }
        return V;
    }
};
}
