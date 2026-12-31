#pragma once

#include "../KOOPWorld/Public/KoopEaves.h"
#include "../KOOPWorld/Public/KoopMesh.h"
#include <unordered_map>

namespace KoopEaves
{
struct Strip
{
    float Size, Top, Bottom, Centre, Count, Phase, RadiusU, RadiusV;
};

inline Strip Atlas(Layout Kind)
{
    // palace_textures.tileend measures y from the bottom and draws 16
    // flowers. squeeze() repeats the royal strip twice. The old sheet is
    // reduced by half. The Bukchon atlas starts at the top of the picture.
    if (Kind==Layout::Palace) return {1024,866,910,1024-112-.64f*48,16,0,.27f,7.776f};
    if (Kind==Layout::Royal) return {2048,1818,1886,2048-160-.64f*72,32,0,.27f,15.552f};
    // The painted disc extends above the first UV rail. Keep its lip
    // inside the 1.5 px gutter used by kit.at, even on the finest LOD.
    return {Kind==Layout::Hanok ? 512.f : 1024.f,437.5f,454.5f,445.f,16,.5f,.2292f,7.35f};
}

inline bool ReadRow(Layout Kind,const KoopGeometry::Vertex (&Triangle)[3],Row& Out)
{
    if (Kind==Layout::None) return false;
    const auto S=Atlas(Kind);
    // The source splits a quad into two triangles. Exactly one has its
    // whole bottom edge. Preserve cyclic order: negative cross in KWM.
    const auto Near=[&](int I,float V){return std::abs(Triangle[I].UV[1]*S.Size-V)<.42f;};
    for (int I=0;I<3;++I)
    {
        const int J=(I+1)%3,K=(I+2)%3;
        if (!Near(I,S.Top) || !Near(J,S.Bottom) || !Near(K,S.Bottom)) continue;
        const auto& Top=Triangle[I];
        const auto& A=Triangle[J];
        const auto& B=Triangle[K];
        const auto& Foot=std::abs(A.UV[0]-Top.UV[0])<std::abs(B.UV[0]-Top.UV[0]) ? A : B;
        const auto Position=[](const KoopGeometry::Vertex& V){return Point{V.P[0],V.P[1],V.P[2]};};
        const Point Vertical=Position(Top)-Position(Foot);
        const float H=Vertical.Z;
        if (std::abs(Foot.UV[0]-Top.UV[0])>.00002f || !(H>=10 && H<=55) ||
            Vertical.X*Vertical.X+Vertical.Y*Vertical.Y>.25f) return false;
        // The lv=3 palace kit already builds its own projecting caps on
        // a 21 cm fascia. The solid Bukchon kit has flat UVs instead.
        if (S.Phase==0.f && std::abs(H-21.f)<1.f) return false;
        const float Length=std::abs(B.UV[0]-A.UV[0])*S.Count;
        if (!(Length>.6f && Length<=512 && std::abs(A.UV[0])<4096)) return false;
        const Point Step=(Position(B)-Position(A))*(1.f/Length);
        const float Pitch=std::sqrt(Step.X*Step.X+Step.Y*Step.Y);
        if (!(Pitch>=16 && Pitch<=39 && std::abs(Step.Z)<Pitch*.55f)) return false;
        const float Start=(A.UV[0]*S.Count-S.Phase)*(B.UV[0]>A.UV[0] ? 1.f : -1.f);
        // Half-printed circles at mitres and hips stay on the original
        // artwork. Do not place two raised lips over the same corner.
        const float Margin=S.Phase==0.f ? .48f : .31f;
        const float First=std::ceil(Start+Margin)-Start, Last=Length-Margin;
        if (First>Last) return false;
        const float Depth=S.Bottom-S.Top;
        Out={Position(A)+Step*First+Point{0,0,H*(S.Bottom-S.Centre)/Depth},Step,
             Pitch*S.RadiusU,H*S.RadiusV/Depth,std::uint32_t(1.f+Last-First)};
        return Out.Valid();
    }
    return false;
}

// Adjacent roofs can share a line or intersect on an old footprint.
// Test the actual oriented bounds once in the editor. Keep only the
// complete spans left after clipping, never this transient lookup table.
class Occupancy
{
    struct Bound
    {
        Point Centre,Normal;
        float W,H;

        bool Touches(const Bound& B) const
        {
            const Point D=Centre-B.Centre;
            if (std::abs(D.Z)>H+B.H) return false;
            const float Cos=std::abs(Normal.Dot(B.Normal));
            const float Sin=std::abs(Normal.X*B.Normal.Y-Normal.Y*B.Normal.X);
            const auto Split=[&](Point N,float A,float Other)
            {
                return std::abs(D.Dot(N))>std::max(4.1f,.28f*A+Other*(.28f*Cos+Sin)+.4f) ||
                       std::abs(D.X*N.Y-D.Y*N.X)>A+Other*(Cos+.28f*Sin)+.35f;
            };
            return !Split(Normal,W,B.W) && !Split(B.Normal,B.W,W);
        }
    };
    std::unordered_multimap<std::int64_t,Bound> Cells;

public:
    bool Add(const Row& R,std::uint32_t I,Layout Kind)
    {
        Point N{-R.Step.Y,R.Step.X,0};
        N=N*(1.f/std::sqrt(N.Square()));
        Bound B{R.At(I)+N*(.185f*R.Width),N,R.Width,R.Height};
        if (Kind==Layout::Royal || Kind==Layout::Palace)
        {
            const float Down=.52f*R.Height*(Kind==Layout::Royal ? 72.f : 48.f)/Atlas(Kind).RadiusV;
            B.Centre.Z-=(Down-R.Height)*.5f;
            B.H=(Down+R.Height)*.5f;
            B.W*=.47f/.27f;
        }
        const auto Cell=[](float F){return std::int64_t(std::floor(F/64.f));};
        constexpr std::int64_t Stride=65536;
        const auto Key=Cell(B.Centre.X)+Stride*(Cell(B.Centre.Y)+Stride*Cell(B.Centre.Z));
        for (int K=-1;K<=1;++K) for (int J=-1;J<=1;++J) for (int L=-1;L<=1;++L)
        {
            const auto Range=Cells.equal_range(Key+L+Stride*(J+Stride*K));
            for (auto It=Range.first;It!=Range.second;++It) if (B.Touches(It->second)) return false;
        }
        Cells.emplace(Key,B);
        return true;
    }
};

inline std::vector<Row> Extract(const KoopGeometry::View& Source,Layout Kind)
{
    std::vector<Row> Out;
    std::size_t Inspected=0;
    Occupancy Used;
    for (std::uint32_t I=0;I<Source.Indices;I+=3)
    {
        const KoopGeometry::Vertex Face[]={Source.At(Source.Index(I)),Source.At(Source.Index(I+1)),Source.At(Source.Index(I+2))};
        Row R{};
        if (!ReadRow(Kind,Face,R)) continue;
        Inspected+=R.Count;
        if (Inspected>262144) return {};
        bool Start=true;
        for (std::uint32_t J=0;J<R.Count;++J)
        {
            if (!Used.Add(R,J,Kind)) {Start=true;continue;}
            if (Start)
            {
                if (Out.size()==MaxRows) return {};
                Out.push_back({R.At(J),R.Step,R.Width,R.Height,1});
                Start=false;
            }
            else ++Out.back().Count;
        }
    }
    return Out;
}

// Editor only. One reusable cap per UV layout, sampled from the original
// albedo and lamp sheet. X faces out, Y spans the eave and Z points up.
class Mould
{
    std::vector<KoopGeometry::Vertex> Corners;
    std::vector<std::uint32_t> Faces;

    void Triangle(std::uint32_t A,std::uint32_t B,std::uint32_t C)
    {
        const auto P=[&](std::uint32_t I)
        {
            const auto& V=Corners[I];
            return Point{V.P[0],V.P[1],V.P[2]};
        };
        const Point U=P(C)-P(A),V=P(B)-P(A);
        for (auto I:{A,B,C})
        {
            Faces.push_back(I);
            auto& N=Corners[I].N;
            N[0]+=U.Y*V.Z-U.Z*V.Y;
            N[1]+=U.Z*V.X-U.X*V.Z;
            N[2]+=U.X*V.Y-U.Y*V.X;
        }
    }

public:
    std::uint32_t Vertices=0,Indices=0;
    const KoopGeometry::Vertex& At(std::size_t I) const {return Corners[I];}
    std::uint32_t Index(std::size_t I) const {return Faces[I];}

    Mould(Layout Kind,int Level)
    {
        const auto S=Atlas(Kind);
        const std::uint32_t Divisions=Level==0 ? 48 : Level==1 ? 24 : 12;
        const float Relief=Level==2 ? .52f : 1.f;
        const auto Add=[&](float Y,float Z,float Depth,float Shade)
        {
            // Six raised petals match palace_textures.flower, including
            // its central boss. The plain hanok mould has concentric rings.
            if (S.Phase==0.f && !Level)
            {
                for (int K=0;K<6;++K)
                {
                    const float A=float(K)*1.04719755f;
                    const float U=Y-.3844f*std::cos(A),V=Z-.3844f*std::sin(A);
                    const float Mask=std::max(0.f,1.f-(U*U+V*V)/.04982f);
                    Depth+=.09f*Mask*Mask;
                }
            }
            const float U=(6.f+S.Phase+Y*S.RadiusU)/S.Count,V=(S.Centre-Z*S.RadiusV)/S.Size;
            Corners.push_back({{Depth*Relief,Y,Z},{},{U,V},{U,V},{Shade,Shade,Shade,1}});
        };
        const auto Ring=[&](float Radius,float Depth,float Shade)
        {
            const auto Start=std::uint32_t(Corners.size());
            for (std::uint32_t I=0;I<Divisions;++I)
            {
                const float A=6.283185307f*float(I)/float(Divisions);
                Add(Radius*std::cos(A),Radius*std::sin(A),Depth,Shade);
            }
            for (std::uint32_t I=0;I<Divisions;++I)
            {
                const auto A=Start+I,B=Start+(I+1)%Divisions;
                if (Start==1) Triangle(0,B,A);
                else
                {
                    Triangle(A-Divisions,B,A);
                    Triangle(A-Divisions,B-Divisions,B);
                }
            }
        };
        Add(0,0,.45f,1);
        if (Level==0)
        {
            Ring(.09f,.435f,1);
            Ring(.16f,.396f,1);
            Ring(.19f,.34f,.94f);
            Ring(.25f,.33f,1);
            Ring(.31f,.307f,.94f);
            Ring(.35f,.264f,.88f);
            Ring(.4f,.25f,.94f);
            Ring(.46f,.239f,.95f);
            Ring(.52f,.231f,.93f);
            Ring(.58f,.222f,.90f);
            Ring(.62f,.216f,.85f);
            Ring(.68f,.223f,.81f);
            Ring(.725f,.249f,.86f);
            Ring(.759f,.31f,.95f);
            Ring(.796f,.369f,1);
            Ring(.852f,.393f,1);
            Ring(.912f,.387f,1);
            Ring(.973f,.352f,.98f);
            Ring(1,.304f,.91f);
            Ring(1,.235f,.78f);
        }
        else if (Level==1)
        {
            Ring(.2f,.346f,1);
            Ring(.36f,.266f,.95f);
            Ring(.65f,.218f,.82f);
            Ring(.77f,.328f,.96f);
            Ring(.89f,.393f,1);
            Ring(1,.304f,.9f);
        }
        else
        {
            Ring(.65f,.24f,.93f);
            Ring(1,.33f,1);
        }
        Ring(.984f,-.075f,.56f);
        if (Level<2 && S.Phase==0.f)
        {
            // The V-shaped pendant below the flower is painted from
            // .12 to .80 in tileend(). Sweep its return and recessed line
            // into the same mould. No separate material or batch.
            const float Repeat=Kind==Layout::Royal ? 72.f : 48.f;
            const auto Start=std::uint32_t(Corners.size());
            const std::uint32_t Steps=Level ? 6 : 14;
            for (std::uint32_t J=0;J<8;++J)
            {
                for (std::uint32_t I=0;I<=Steps;++I)
                {
                    const float U=.47f*(2.f*float(I)/float(Steps)-1.f);
                    const float H=.12f+.4f*std::abs(U);
                    const float Edge=std::abs(U)/.47f;
                    const float Heights[]={H,H+.018f,H+.05f,H+.077f,H+.096f,H+.118f,.66f,.68f};
                    const float Depths[]={-.015f,.14f,.165f,.124f,.105f,.142f,.10f,-.015f};
                    const float Shades[]={.53f,.82f,1.f,.86f,.69f,.91f,.84f,.56f};
                    const float Depth=I==0 || I==Steps ? -.015f : Depths[J]-.044f*Edge*Edge;
                    Add(U/S.RadiusU,(Heights[J]-.64f)*Repeat/S.RadiusV,Depth,Shades[J]);
                    if (I && J)
                    {
                        const auto A=Start+(J-1)*(Steps+1)+I-1;
                        Triangle(A,A+Steps+2,A+1);
                        Triangle(A,A+Steps+1,A+Steps+2);
                    }
                }
            }
        }
        for (auto& V:Corners)
        {
            auto& N=V.N;
            const float Scale=1.f/std::sqrt(N[0]*N[0]+N[1]*N[1]+N[2]*N[2]);
            for (auto& F:N) F*=Scale;
        }
        Vertices=std::uint32_t(Corners.size());
        Indices=std::uint32_t(Faces.size());
    }
};
}
