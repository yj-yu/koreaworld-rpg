#include "../Source/KOOPWorldEditor/KoopEaveMould.h"
#include <array>
#include <cassert>
#include <cstdio>
#include <limits>

using namespace KoopEaves;
using Vertex=KoopGeometry::Vertex;

static Row Band(Layout Kind,bool Mirror)
{
    const auto S=Atlas(Kind);
    const auto Corner=[&](float X,bool Top)
    {
        Vertex V{};
        V.P[0]=X;
        const float Height=S.Phase==0.f ? 30.f : 19.f;
        V.P[2]=X*.05f+(Top ? Height : 0.f);
        V.UV[0]=(Mirror ? -1.f : 1.f)*X/25.f/S.Count;
        // Account for the coordinate quantization on the shared GLBs.
        V.UV[1]=(Top ? S.Top+.22f : S.Bottom-.1f)/S.Size;
        return V;
    };
    Row R{};
    Vertex Face[]={Corner(-50,true),Corner(-50,false),Corner(50,false)};
    assert(ReadRow(Kind,Face,R));
    const bool Palace=S.Phase==0.f;
    assert(R.Count==(Palace ? 3u : 4u));
    assert(std::abs(R.Step.X-25)<.001f && std::abs(R.Step.Z-1.25f)<.001f);
    assert(std::abs(R.Start.X+(Palace ? 25.f : 37.5f))<.001f);
    if (Palace)
    {
        Face[0].P[2]-=9;
        assert(!ReadRow(Kind,Face,R)); // already has 3D tile ends
        Face[0].P[2]+=9;
    }
    assert(!ReadRow(Kind==Layout::Royal ? Layout::Palace : Layout::Royal,Face,R));
    Face[1]=Corner(50,true);
    assert(!ReadRow(Kind,Face,R)); // second triangle of the same quad
    Face[0]=Face[1]=Face[2];
    assert(!ReadRow(Kind,Face,R)); // solid hanok kit
    return R;
}

int main()
{
    for (auto Kind:{Layout::Palace,Layout::Royal,Layout::Hanok,Layout::TallHanok})
    {
        const auto R=Band(Kind,false);
        Band(Kind,true);
        Occupancy Used;
        assert(Used.Add(R,0,Kind) && Used.Add(R,1,Kind) && !Used.Add(R,0,Kind));
        Row Adjacent=R;
        Adjacent.Start.Y+=.3f;
        assert(!Used.Add(Adjacent,0,Kind));
        Adjacent.Start.Z+=60;
        assert(Used.Add(Adjacent,0,Kind));
        std::uint32_t Last=10000;
        for (int Level=0;Level<3;++Level)
        {
            const Mould M(Kind,Level);
            assert(M.Indices>0 && M.Indices%3==0 && M.Indices<Last);
            for (std::uint32_t I=0;I<M.Indices;++I) assert(M.Index(I)<M.Vertices);
            const auto S=Atlas(Kind);
            for (std::uint32_t I=0;I<M.Vertices;++I)
            {
                const auto& V=M.At(I);
                Point N{V.N[0],V.N[1],V.N[2]};
                assert(std::abs(N.Square()-1.f)<.00001f);
                assert(V.UV[1]*S.Size>S.Top && V.UV[1]*S.Size<S.Bottom);
                const float Margin=S.Phase==0.f && Level<2 ? .47f : S.RadiusU;
                assert(std::abs(V.UV[0]*S.Count-6-S.Phase)<=Margin+.00001f);
            }
            Last=M.Indices;
        }
    }

    std::array<Row,35> Rows{};
    for (std::size_t I=0;I<Rows.size();++I)
        Rows[I]={{-6000,float(I*60),300},{25,0,0},6,6,480};
    const auto* Data=reinterpret_cast<const std::uint8_t*>(Rows.data());
    Window W;
    assert(!W.Open(nullptr,0) && !W.Open(Data,sizeof(Rows)-1));
    assert(W.Open(Data,sizeof(Rows)));
    std::array<Point,Window::Limit> Poses{};
    unsigned Writes=0,Possible=0;
    auto Write=[&](unsigned I,const Row&,Point P){assert(I<Poses.size());Poses[I]=P;++Writes;};
    for (int X=-8000;X<=8000;X+=80)
    {
        const Point Eye{float(X),400,180};
        W.Visit(Eye,Write);
        assert(W.Visible()<=Window::Limit);
        if (X==0) assert(W.Visible()==Window::Limit);
        for (std::size_t I=0;I<W.Visible();++I) assert((Poses[I]-Eye).Square()<=Window::Leave*Window::Leave);
        Possible+=unsigned(W.Visible());
        const auto Before=Writes;
        W.Visit(Eye,Write);
        assert(Writes==Before);
    }
    assert(!W.Visible() && Writes && Writes<Possible/2);
    Rows.front().Start.X=std::numeric_limits<float>::quiet_NaN();
    assert(!W.Open(Data,sizeof(Rows)));
    std::printf("Painted eaves: four UV layouts, three LODs, %u of %u slot writes\n",Writes,Possible);
}
