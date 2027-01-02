#include "../Source/KOOPWorld/Public/KoopReliefLevels.h"
#include "../Source/KOOPWorldEditor/KoopGardenStone.h"
#include <array>
#include <cassert>
#include <cstring>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopGarden;
static_assert(KoopSurfaces::HasRaster(KoopSurfaces::EFinish::Garden));

static bool Original(const Point& V) { return V.Tags[0]==0.f || V.Tags[0]>=4.f; }

static void Check(const Source& Web,bool Stone,bool Street)
{
    Masonry Cut;
    assert(Cut.Form(Web,Street));
    assert(Cut.Pillars==(Stone ? 104u : 0u) && Cut.Shared==(Stone ? 4u : 0u));
    assert(Cut.Rails==(Stone ? 95u : 0u) && Cut.Decks==(Stone ? 54u : 0u));
    assert(Cut.Copings==(Stone ? 494u : 232u));
    assert(Cut.Indices/3<(Street ? 74000u : 360000u));
    using Edge=std::array<Vec,2>;
    std::vector<Edge> Outside,Inside;
    Id Next=0,Kept=0;
    for (Id I=0;I<Cut.Indices;I+=3)
    {
        const auto& A=Cut.At(Cut.Index(I));
        const auto& B=Cut.At(Cut.Index(I+1));
        const auto& C=Cut.At(Cut.Index(I+2));
        if (Original(A))
        {
            // Compare every visible corner, including all 3,040 timber
            // triangles on the white bridge and the island soil.
            while (Next<Web.Indices && !Original(Web.At(Web.Index(Next)))) Next+=3;
            assert(Next+3<=Web.Indices);
            for (Id J=0;J<3;++J)
            {
                const Point V=Web.At(Web.Index(Next++));
                assert(!std::memcmp(&V,&Cut.At(Cut.Index(I+J)),sizeof(V)));
            }
            ++Kept;
            continue;
        }
        const Vec N=KoopGate::Normal(A);
        assert(std::abs(Length(N)-1.)<1.e-5);
        const Vec P[]={Position(A),Position(B),Position(C)};
        Vec Packed[3]{};
        for (Id J=0;J<3;++J)
        {
            const Vec Q=P[(J+1)%3];
            if (P[J]<Q) Outside.push_back({P[J],Q});
            else Inside.push_back({Q,P[J]});
            for (Id K=0;K<3;++K) Packed[J][K]=std::round(P[J][K]*16.)/16.;
        }
        // Rounding to the Nanite precision cannot crush or flip a facet.
        auto Area=[](const Vec* V) {return Cross(Delta(V[2],V[0]),Delta(V[1],V[0]));};
        assert(Dot(Area(P),N)>.001 && Dot(Area(Packed),N)>.001);
        const double U=(B.UV[0]-A.UV[0])*(C.UV[1]-A.UV[1])-(C.UV[0]-A.UV[0])*(B.UV[1]-A.UV[1]);
        assert(std::abs(U)>1.e-12);
    }
    assert(Kept==Cut.OriginalFaces && Kept==(Stone ? 660u : 3512u));
    // A closed block uses each directed edge once in each direction.
    std::sort(Outside.begin(),Outside.end());
    std::sort(Inside.begin(),Inside.end());
    assert(Outside==Inside);
    assert(std::adjacent_find(Outside.begin(),Outside.end())==Outside.end());
    std::cout<<"[PASS] Garden "<<(Stone ? "Gyeonghoeru " : "Hyangwonjeong ")
        <<(Street ? "street " : "near ")<<Cut.Indices/3<<" faces, "<<Outside.size()<<" paired edges\n";
}

int main()
{
    for (bool Stone:{true,false})
    {
        std::ifstream File(Stone ? "stone.kwm" : "wood.kwm",std::ios::binary);
        std::vector<std::uint8_t> Raw((std::istreambuf_iterator<char>(File)),{});
        Source Web;
        assert(Web.Open(Raw.data(),Raw.size()));
        Check(Web,Stone,false);
        Check(Web,Stone,true);
        Id First=0;
        while (First<Web.Vertices && Web.At(First).Tags[0]!=2.f) ++First;
        assert(First<Web.Vertices);
        const float Gap=3.f;
        std::memcpy(Raw.data()+16+First*sizeof(Point)+offsetof(Point,Tags)+4,&Gap,4);
        Masonry Invalid;
        assert(Web.Open(Raw.data(),Raw.size()) && !Invalid.Form(Web,false));
    }
}
