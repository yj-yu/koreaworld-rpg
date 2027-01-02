#include "../Source/KOOPWorld/Public/KoopWalks.h"
#include <algorithm>
#include <cassert>
#include <chrono>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopCrowd;
using Bytes=std::vector<Byte>;

static Bytes Load(const char* Name)
{
    std::ifstream In(Name,std::ios::binary);
    assert(In);
    return Bytes(std::istreambuf_iterator<char>(In),std::istreambuf_iterator<char>());
}

static bool Open(const Bytes& B)
{
    KoopLayers::Frame F;
    return F.Open(B.data(),B.size());
}

int main()
{
    using namespace KoopLayers;
    assert(!(SupportedExt(true,true)&WalkData) && (SupportedExt(true,false,true)&WalkData));
    assert(!(SupportedExt(false,true,true)&WalkData));
    const auto Modern=Load("modern.kwf"),Legacy=Load("legacy.kwf");
    Frame F;
    assert(Open(Legacy) && Open(Load("reverse.kwf")) && !Open(Load("orphan.kwf")));
    assert(F.Open(Modern.data(),Modern.size()) && F.Count==3 && F.WalkCount==2);
    assert(F.AtWalk(0).Index==0 && F.AtWalk(1).Index==2 && F.AtWalk(2).Clip==0);
    const std::size_t At=std::size_t(F.Walks-Modern.data());
    for (const auto& Item:std::vector<std::pair<U32,Byte>>{{4,0},{4,25},{5,0},{5,25},{8,0},{8,1},
        {8,3},{12,0},{12,25},{13,1},{14,1}})
    {
        auto Bad=Modern;
        Bad[At+Item.first]=Item.second;
        assert(!Open(Bad));
    }
    const auto KGC=Load("Citizens.kgc"),KGW=Load("Walks.kgw");
    Collection C;
    WalkTable Table;
    assert(C.Open(KGC.data(),KGC.size(),81));
    assert(!Table.Open(C,nullptr,0) && !Table.Open(C,KGW.data(),KGW.size()-1));
    const auto& First=C.Rigs.front();
    const Gait G{0,.35f,0,0,0};
    const Walk W{0,3,0,0};
    assert(Table.Sample(First,0,4,G,W).V[23]==First.Sample(4,G).V[23]);
    for (const U32 I:{0u,4u,8u,12u,16u,48u,53u})
    {
        auto Bad=KGW;
        Bad[I]^=128;
        assert(!Table.Open(C,Bad.data(),Bad.size()) && Table.Poses.empty());
    }
    assert(Table.Open(C,KGW.data(),KGW.size()));
    U32 Different=0,Samples=0;
    float Depth=0;
    for (U32 I=0;I<C.Rigs.size();++I)
    {
        const Rig& Body=C.Rigs[I];
        const std::size_t Origin=16+I*(36+24*16*20*24)+36;
        const auto Value=[&](U32 Clip,U32 Row,U32 Index)
        {
            std::int16_t Q;
            const auto Offset=Origin+((Clip-1)*16+Row)*20*24+Index*2;
            std::memcpy(&Q,KGW.data()+Offset,2);
            return float(Q)/2048.f;
        };
        for (Byte K=1;K<=WalkClips;++K)
        {
            const Walk Clip{0,K,0,0};
            bool Changed=false;
            for (U32 R=0;R<16;++R)
            {
                const auto A=Table.Sample(Body,I,R,G,Clip);
                const auto B=Body.Sample(R,G);
                for (U32 J=0;J<240;++J)
                {
                    const float X=Value(K,R,J),Y=Value(K,(R+1)%16,J);
                    assert(std::abs(A.V[J]-(X+(Y-X)*G.Phase))<1e-6f);
                    if (std::abs(A.V[J]-B.V[J])>.01f) Changed=true;
                }
                for (const auto& Shoe:Body.Shoes.Points) if (Shoe.Sole)
                {
                    const auto Foot=Body.Skin(Body.Rest[Shoe.Index],A,R,G);
                    Depth=std::max(Depth,-Foot.P[2]);
                }
                ++Samples;
            }
            Different+=Changed;
        }
        for (U32 R=0;R<48;++R)
        {
            const auto A=Body.Sample(R,G);
            const auto B=Table.Sample(Body,I,R,G,R<16 ? Walk{} : W);
            assert(!std::memcmp(A.V,B.V,sizeof(A.V)));
        }
        const auto Prev=Table.Sample(Body,I,4,G,Walk{0,17,0,0});
        const auto Now=Table.Sample(Body,I,4,G,W);
        const auto Mixed=Table.Sample(Body,I,4,G,Walk{0,W.Clip,17,32768});
        const auto Cross=Table.Sample(Body,I,4,Gait{0,G.Phase,24.5f,25,.75f},W);
        for (U32 J=0;J<240;++J)
        {
            assert(std::abs(Mixed.V[J]-Now.V[J]-(Prev.V[J]-Now.V[J])*(32768.f/65535))<1e-6f);
            assert(std::abs(Cross.V[J]-(.25f*Now.V[J]+.375f*(Body.Rows[24].V[J]+Body.Rows[25].V[J])))<1e-6f);
        }
    }
    assert(Different>=C.Rigs.size()*20);
    std::cout<<"[PASS] "<<Samples<<" joint samples, "<<Different<<" alternate recordings, "
             <<Depth<<" cm deepest raw sole. Optional, reordered and invalid blocks checked.\n";
    volatile float Result=0;
    const auto Time=[&](bool Styled)
    {
        const auto Start=std::chrono::steady_clock::now();
        for (U32 I=0;I<120000;++I)
        {
            const U32 Body=I%C.Rigs.size();
            const auto Value=Table.Sample(C.Rigs[Body],Body,I%16,G,
                Styled ? Walk{0,Byte(I%24+1),0,0} : Walk{});
            Result+=Value.V[I%240];
        }
        return std::chrono::duration<double,std::micro>(std::chrono::steady_clock::now()-Start).count()/10000;
    };
    const auto Old=Time(false),New=Time(true);
    assert(std::isfinite(Result));
    std::cout<<"[PASS] 12 poses, ordinary "<<Old<<" us, selected "<<New<<" us.\n";
}
