#include "../Source/KOOPWorld/Public/KoopReliefLevels.h"
#include "../Source/KOOPWorldEditor/KoopJeongjeonRoof.h"
#include <cassert>
#include <deque>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopJeongjeon;
static_assert(KoopSurfaces::HasRaster(KoopSurfaces::EFinish::JeongjeonRoof));

static void Check(const View& Source,bool Street)
{
    using namespace KoopGate;
    KoopJeongjeon::Roof Cut;
    assert(Cut.Form(Source,Street));
    assert(Cut.Sheets==6 && Cut.Channels==2*336+4*35 && Cut.Guides==296);
    assert(Cut.Indices/3<(Street ? 180000u : 4300000u));
    std::vector<Vec> Ends,Tops;
    std::deque<Vec> Rim;
    Id Laps=0,Centres=0,ApronStarts=0;
    std::vector<Point> Discs;
    for (Id I=Cut.OriginalEnd;I<Cut.Vertices;++I)
    {
        const auto& V=Cut.At(I);
        assert(std::abs(Length(Normal(V))-1.)<.00001);
        if (V.Tags[0]==3.f)
        {
            if (V.UV[0]==0.f && V.UV[1]==0.f) Discs.push_back(V);
            assert(std::hypot(V.UV[0],V.UV[1])<2.17f);
            continue;
        }
        if (V.Tags[0]==4.f)
        {
            if (V.UV[0]==0.f && V.UV[1]<0.f) ++ApronStarts;
            assert(V.UV[0]>=0.f && V.UV[0]<=1.f && V.UV[1]>=-.03f && V.UV[1]<=1.05f);
            continue;
        }
        assert(V.Tags[0]==1.f || V.Tags[0]==2.f);
        if (V.Tags[0]==2.f)
        {
            if (V.UV[1]==0.f)
            {
                assert(std::size_t(I)>0 && Cut.At(I-1).UV[1]<-.08f);
                assert(!Rim.empty() && Position(V)==Rim.front());
                Rim.pop_front();
            }
            continue;
        }
        assert(V.N[2]>.01f);
        if (V.UV[1]==0.f) Rim.push_back(Position(V));
        if (V.Tags[1]!=1.f) continue;
        if (V.UV[1]==0.f) Ends.push_back(Position(V));
        if (V.UV[1]==33.f || (V.UV[1]==15.f && V.P[2]<700.f)) Tops.push_back(Position(V));
        if (std::abs((V.UV[1]-std::floor(V.UV[1]))-.03f)<.001f) ++Laps;
    }
    assert(Rim.empty() && Ends.size()==812 && Tops.size()==812);
    assert(Street ? Laps==0 : Laps==Cut.Covers);
    Id Original=0,Guides=0;
    for (const auto& Piece:Pieces(Source))
    {
        const auto Size=Piece.Points.size();
        if (Size==13)
        {
            // Face-centre vertices have an axial normal. Verify each of
            // the old medallions survives in place, down to its paint.
            Vec Lo=Position(Source.At(Piece.Points[0])),Hi=Lo;
            for (auto Key:Piece.Points) for (int J=0;J<2;++J)
            {
                Lo[J]=std::min(Lo[J],double(Source.At(Key).P[J]));
                Hi[J]=std::max(Hi[J],double(Source.At(Key).P[J]));
            }
            const int Depth=Hi[0]-Lo[0]<Hi[1]-Lo[1] ? 0 : 1;
            for (auto Key:Piece.Points)
            {
                const auto Q=Source.At(Key);
                if (std::abs(Q.N[Depth])<.99f) continue;
                auto Fit=std::find_if(Discs.begin(),Discs.end(),[&](const Point& P){return Position(Q)==Position(P);});
                assert(Fit!=Discs.end() && !std::memcmp(Q.Colour,Fit->Colour,sizeof(Q.Colour)));
                assert(Dot(Normal(*Fit),Normal(Q))>.998);
                ++Centres;
            }
            continue;
        }
        if (Size==450 || Size==74) continue;
        if (Size==1350 || Size==185)
        {
            // Locate the old crest anchors independently by sorting each
            // group on its long axis then checking the low and high ends.
            auto Keys=Piece.Points;
            const int Axis=Size==1350 ? 1 : 0,Rows=Size==1350 ? 6 : 5;
            std::sort(Keys.begin(),Keys.end(),[&](Id A,Id B){return Source.At(A).P[Axis]<Source.At(B).P[Axis];});
            for (int I=Rows;I<int(Size);I+=2*Rows)
            {
                auto Pair=std::minmax_element(Keys.begin()+I,Keys.begin()+I+Rows,
                    [&](Id A,Id B){return Source.At(A).P[2]<Source.At(B).P[2];});
                auto Matches=[&](const std::vector<Vec>& Test,Id Key)
                {
                    return std::count_if(Test.begin(),Test.end(),[&](Vec Pos)
                    {return Length(Delta(Pos,Position(Source.At(Key))))<.002;});
                };
                // Both opposing slopes must meet at precisely one ridge.
                assert(Matches(Ends,*Pair.first)==1 && Matches(Tops,*Pair.second)==2);
                ++Guides;
            }
            continue;
        }
        for (auto I:Piece.Points)
        {
            const auto V=Source.At(I);
            assert(!std::memcmp(&V,&Cut.At(Original++),sizeof(V)));
        }
    }
    assert(Original==Cut.OriginalEnd && Guides==296 && Centres==296);
    assert(Discs.size()==812 && Cut.Discs==812 && Cut.Aprons==806 && ApronStarts==806);
    for (Id T=0;T<Cut.Indices;T+=3)
    {
        const auto& A=Cut.At(Cut.Index(T));
        if (!A.Tags[0]) continue;
        const auto& B=Cut.At(Cut.Index(T+1));
        const auto& C=Cut.At(Cut.Index(T+2));
        const auto N=Cross(Delta(Position(C),Position(A)),Delta(Position(B),Position(A)));
        assert(Length(N)>.001);
        if (A.Tags[0]==3.f)
        {
            // Follow the impression over the outer edge. A planar
            // projection would fold back where the cylinder narrows.
            const double SignedArea=(B.UV[0]-A.UV[0])*(C.UV[1]-A.UV[1])-(C.UV[0]-A.UV[0])*(B.UV[1]-A.UV[1]);
            assert(SignedArea<-.001);
        }
        for (const auto* V:{&A,&B,&C})
            assert(V->Tags[0]==A.Tags[0] && Dot(Unit(N),Normal(*V))>.27);
    }
    std::cout<<"[PASS] Jeongjeon roof "<<(Street ? "street" : "close")<<", "<<Cut.Guides
        <<" original runs, "<<Cut.Channels<<" total, "<<Laps<<" overlaps, "<<Cut.Discs<<" round ends, "<<Cut.Aprons<<" aprons, "<<Cut.Indices/3<<" triangles\n";
}

int main()
{
    std::ifstream In("jeongjeon-roof.kwm",std::ios::binary);
    assert(In);
    std::vector<std::uint8_t> Bytes((std::istreambuf_iterator<char>(In)),std::istreambuf_iterator<char>());
    View Source;
    assert(Source.Open(Bytes.data(),Bytes.size()));
    Check(Source,false);
    Check(Source,true);
}
