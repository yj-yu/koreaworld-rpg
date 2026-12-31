#include "../Source/KOOPWorldEditor/KoopLanternMould.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>

using namespace KoopPaper;
static void Faces(const Mesh& M)
{
    assert(M.Vertices && M.Indices && M.Indices%3==0);
    for (const auto& P:M.Points)
    {
        const float Length=P.N[0]*P.N[0]+P.N[1]*P.N[1]+P.N[2]*P.N[2];
        assert(std::abs(Length-1.f)<.001f);
    }
    for (IndexType T=0;T<M.Indices;T+=3)
    {
        const auto A=M.At(M.Index(T)),B=M.At(M.Index(T+1)),C=M.At(M.Index(T+2));
        double D[3],E[3];
        for (int I=0;I<3;++I)
        {
            D[I]=B.P[I]-A.P[I];
            E[I]=C.P[I]-A.P[I];
        }
        double Dot=0.;
        for (int I=0;I<3;++I)
        {
            int J=(I+1)%3,K=(I+2)%3;
            Dot+=(D[J]*E[K]-D[K]*E[J])*(A.N[I]+B.N[I]+C.N[I]);
        }
        assert(Dot<-.000001);
    }
}

static std::vector<unsigned char> Read(const char* File)
{
    std::ifstream Input(File,std::ios::binary);
    return {std::istreambuf_iterator<char>(Input),{}};
}

int main()
{
    View V;
    Layout L;
    const auto Glow=Read("place-bongeunsa-yard-glow.kwm");
    assert(V.Open(Glow.data(),Glow.size()) && L.Read(V));
    assert(L.Count>100 && L.Styles[0].Instances.size()>L.Styles[1].Instances.size());
    assert(!L.Styles[1].Instances.empty() && L.Rest.Indices+60*L.Count==V.Indices);
    const auto Total=L.Count;
    // Replace only complete lanterns. Undo the fit at the coarsest
    // level and compare each source corner in world space.
    IndexType Kept=0,Next[]={0,0};
    double Worst=0.;
    for (IndexType T=0;T<V.Indices;)
    {
        Pattern Test[2];
        if (!Identify(V,T,Test))
        {
            for (int I=0;I<3;++I)
            {
                const auto A=L.Rest.At(L.Rest.Index(Kept++)),B=V.At(V.Index(T++));
                assert(!std::memcmp(&A,&B,sizeof(A)));
            }
            continue;
        }
        const int Cell=Test[0].Instances.empty() ? 1 : 0;
        const auto& Form=L.Styles[Cell];
        const auto& P=Form.Instances[Next[Cell]++];
        const auto Far=Mould(Form,2);
        assert(Far.Indices==60);
        for (IndexType J=0;J<60;++J)
        {
            const auto Source=V.At(V.Index(T++));
            auto Fitted=Far.At(Far.Index(J));
            P.Place(Fitted);
            double Square=0.;
            for (int D=0;D<3;++D) Square+=std::pow(Fitted.P[D]-Source.P[D],2);
            Worst=std::max(Worst,std::sqrt(Square));
            for (int D=0;D<2;++D) assert(std::abs(Source.UV[D]-Fitted.UV[D])<1.e-5f);
        }
    }
    assert(Worst<.1 && Next[0]+Next[1]==Total && Kept==L.Rest.Indices);
    for (const auto& Form:L.Styles)
    {
        auto High=Mould(Form,0),Mid=Mould(Form,1),Far=Mould(Form,2);
        assert(High.Indices>Mid.Indices && Mid.Indices>Far.Indices);
        assert(High.Indices<=3200*3 && Mid.Indices<=256*3);
        Faces(High); Faces(Mid); Faces(Far);
        for (const auto& P:High.Points)
        {
            assert(P.UV[0]>=Form.U0-.0001 && P.UV[0]<=Form.U1+.0001);
            assert(P.UV[1]>=Form.V0-.0001 && P.UV[1]<=Form.V1+.0001);
            assert(P.Tags[0]>=0.f && P.Tags[0]<=1.f);
            assert(P.Tags[1]>=1.f && P.Tags[1]<=2.f);
            assert(P.P[2]<=Form.Up+.0001 && P.P[2]>=-Form.Down-.0001);
            assert(std::hypot(P.P[0],P.P[1])<=Pattern::Radius+.0001);
        }
    }
    for (const auto& P:L.Rest.Points) assert(!P.Tags[0] && !P.Tags[1]);
    const auto Lamp=Read("yard-bell-lamp.kwm");
    assert(V.Open(Lamp.data(),Lamp.size()) && L.Read(V) && L.Count==1 && L.Rest.Indices==6);
    for (unsigned J=0;J<3;++J) Faces(Wish(L,J));
    for (const auto* File:{"yard-bell-chime.kwm","yard-unpainted.kwm"})
    {
        const auto Other=Read(File);
        assert(V.Open(Other.data(),Other.size()) && !L.Read(V));
    }
    // Same atlas and vertex count, broken seam or different winding.
    auto Bad=Lamp;
    Bad[16+6*sizeof(float)+3]^=1;
    assert(V.Open(Bad.data(),Bad.size()) && !L.Read(V));
    Bad=Lamp;
    Bad[16+28*sizeof(Vertex)]=1;
    assert(V.Open(Bad.data(),Bad.size()) && !L.Read(V));
    std::cout<<"Temple paper "<<Total<<" lanterns, "<<Kept/3<<" original faces, worst fit "<<10*Worst<<" mm\n";
}
