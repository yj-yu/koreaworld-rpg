#include "../Source/KOOPWorld/Public/KoopFaces.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <string>

using namespace KoopCrowd;
using Bytes=std::vector<Byte>;
static Bytes Read(const std::string& Path)
{
    std::ifstream In(Path,std::ios::binary);
    assert(In);
    return Bytes(std::istreambuf_iterator<char>(In),std::istreambuf_iterator<char>());
}
static U32 Word(const Bytes& B,std::size_t At)
{
    U32 N;
    assert(At+4<=B.size());
    std::memcpy(&N,B.data()+At,4);
    return N;
}
static void Write(std::ofstream& File,const void* Data,std::size_t Size)
{
    File.write(reinterpret_cast<const char*>(Data),std::streamsize(Size));
    assert(File);
}
int main(int Argc,char** Argv)
{
    assert(Argc==2);
    const std::string Dir=Argv[1];
    const auto Base=Read(Dir+"/Citizens.kgc");
    const auto Extra=Read(Dir+"/Faces.kgf");
    const auto Current=Read(Dir+"/Expression.kxl");
    Collection C,D;
    assert(C.Open(Base.data(),Base.size(),21));
    assert(!AddFaces(C,nullptr,Extra.size(),D));
    assert(AddFaces(C,Extra.data(),Extra.size(),D));
    assert(D.Session==21 && D.Rigs.size()==C.Rigs.size() && D.Rigs.size()>=9);
    assert(!AddFaces(D,Extra.data(),Extra.size(),C));
    assert(!C.Rigs[0].Detailed);
    const auto* First=&D.Rigs[0];
    assert(!AddFaces(C,Extra.data(),Extra.size()-1,D));
    const auto FirstIndex=72u+28*Word(Extra,52);
    const auto Material=FirstIndex+4*Word(Extra,56);
    for (const U32 At:{0u,4u,8u,12u,16u,48u,52u,56u,60u,64u,68u,72u,84u,96u,FirstIndex,Material})
    {
        auto Broken=Extra;
        std::memset(Broken.data()+At,255,4);
        assert(!AddFaces(C,Broken.data(),Broken.size(),D));
        assert(First==&D.Rigs[0]);
    }
    assert((KoopLayers::Supported(false,true)&8)==0);
    assert((KoopLayers::Supported(true,true)&9)==9);
    KoopLayers::Frame Frame;
    assert(Frame.Open(Current.data(),Current.size()));
    assert(Frame.FaceCount==Frame.Count && Frame.Count==C.Rigs.size());
    assert(Frame.AtFace(0).Flags==83 && Frame.AtFace(Frame.Count).Width==1);
    const auto Offset=std::size_t(Frame.Faces-Current.data());
    for (U32 I=0;I<sizeof(Face);I+=4)
    {
        auto Broken=Current;
        std::memset(Broken.data()+Offset+I,255,4);
        assert(!Frame.Open(Broken.data(),Broken.size()) && !Frame.Faces && !Frame.Motion);
    }
    for (const auto& Name:{"WrongActor","WrongSize","MissingGait","Repeated","BadFlags"})
    {
        const auto Broken=Read(Dir+"/"+Name+".kxl");
        assert(!Frame.Open(Broken.data(),Broken.size()));
    }
    assert(Frame.Open(Current.data(),Current.size()));
    const Bytes Motion=Read(Dir+"/Motion.kgm");
    assert(!AddMotion(C,Motion.data(),Motion.size()));
    assert(!AddMotion(D,Motion.data(),Motion.size()-1));
    assert(D.Rigs.front().Tracks.empty());
    assert(AddMotion(D,Motion.data(),Motion.size()));
    const auto* Good=D.Rigs.front().Tracks.data();
    for (const U32 At:{0u,4u,8u,12u,16u,48u,52u,56u,60u})
    {
        Bytes Bad=Motion;
        Bad[At+1]^=0x7f;
        assert(!AddMotion(D,Bad.data(),Bad.size()));
        assert(Good==D.Rigs.front().Tracks.data());
    }
    std::ofstream Dump(Dir+"/Vertices.bin",std::ios::binary);
    std::size_t Count=0,Shown=0,Lids=0,Mouth=0;
    for (U32 I=0;I<Frame.Count;++I)
    {
        const auto F=Frame.AtFace(I);
        const auto G=Frame.At(I);
        const auto A=Frame.Base.At(G.Index);
        assert(F.Index==G.Index && A.Type==1);
        U32 Row;
        const auto* Model=D.Find(A.Model,Row);
        assert(Model && Model==&D.Rigs[I]);
        const auto& R=*Model;
        assert(R.Detailed && R.Rest.size()>C.Rigs[I].Rest.size());
        const Expression E(F,A.Id);
        assert(R.Tracks.size()>100);
        // The low-poly face has actual skin morphs, independent of the
        // older procedural eye and lip tags. Exercise each one in isolation.
        for (U32 K=0;K<7;++K)
        {
            Expression Test(Face{},A.Id);
            Test.Curves={};
            if (K<5) Test.Curves.W[K]=1;
            else if (K==5) Test.Jaw=1;
            else Test.Frown=1;
            U32 Changed=0;
            for (U32 J=0;J<R.Rest.size();++J)
            {
                const auto V=Test.Animate(R,J);
                const auto& BaseV=R.Rest[J];
                if (!std::memcmp(V.P,BaseV.P,sizeof(V.P))) continue;
                assert(V.UV[0]==5*257 && J>=R.First && J<R.First+R.Tracks.size());
                for (U32 L=0;L<3;++L) assert(std::abs(V.P[L]-BaseV.P[L])<3);
                ++Changed;
            }
            assert(Changed>20);
        }
        Face Mask=F;
        Mask.Flags|=FaceMask;
        KoopSocial::Gesture Talk;
        Talk.H.Jaw=.3f;
        Talk.H.Brow=.4f;
        const Expression Covered(Mask,A.Id,&Talk);
        assert(!Covered.Jaw && !Covered.Frown && !Covered.Curves.W[3] && Covered.Curves.W[4]==.4f);
        // Look through the centre with no snap of the eyes, even when
        // the incoming head angle oscillates around zero.
        Face Turn=F;
        Turn.Yaw=-.4f;
        float Last=Expression(Turn,A.Id).Gaze;
        for (int K=-399;K<=400;++K)
        {
            Turn.Yaw=K*.001f;
            const float Now=Expression(Turn,A.Id).Gaze;
            assert(std::abs(Now-Last)<.005f && std::abs(Now)<=.451f);
            Last=Now;
        }
        const auto P=R.Sample(Row,G);
        const U32 N=U32(R.Rest.size());
        Write(Dump,&N,4);
        Write(Dump,&E.Openness,4);
        Write(Dump,&E.Gaze,4);
        for (U32 J=0;J<N;++J)
        {
            const auto& In=R.Rest[J];
            auto V=E.Skin(R,E.Animate(R,J),P,Row,G,F);
            Tint(R,In,F,V.Colour);
            const bool Show=!Hidden(In,F);
            V.Colour[3]=Show ? 1 : 0;
            Write(Dump,&V,sizeof(V));
            Count++;
            if (Show) Shown++;
            const auto Kind=U32(In.Tags[1]);
            if (Kind==7) assert(Show==bool(F.Flags&Glasses));
            if (Kind==8) assert(Show==bool(F.Flags&FaceMask));
            if (In.Tags[0]>15 || Kind==6) assert(Show!=bool(F.Flags&FaceMask));
            if (In.Tags[0]>15) Mouth++;
            else if (In.Tags[0]>5) Lids++;
        }
        const U32 Indices=U32(R.Triangles.size());
        Write(Dump,&Indices,4);
        Write(Dump,R.Triangles.data(),Indices*4);
        // Neutral vertices match the base skin with the web joint cutoff.
        const Face Plain;
        const Expression Still(Plain,A.Id);
        for (U32 J=0;J<C.Rigs[I].Rest.size();++J)
        {
            auto Original=C.Rigs[I].Rest[J];
            if (Original.UV[1]>=.999f) Original.UV[1]=1;
            const auto L=C.Rigs[I].Skin(Original,P,Row,G);
            const auto B=Still.Skin(R,R.Rest[J],P,Row,G,Plain);
            for (int K=0;K<3;++K) assert(std::abs(L.P[K]-B.P[K])<.0001f);
        }
        U32 Closed=0,Open=0;
        for (int Step=0;Step<1200;++Step)
        {
            Face Clock=F;
            Clock.Time=Step/100.f;
            const Expression Blink(Clock,A.Id);
            assert(Blink.Openness>=.079f && Blink.Openness<=1);
            if (Blink.Openness<.1f) Closed++;
            if (Blink.Openness==1) Open++;
        }
        assert(Closed && Open>1000);
    }
    // No duplicate procedural eyes or lips on the modelled faces.
    assert(Shown>Count/2 && Shown<Count && !Lids && !Mouth);
    std::cout<<"[PASS] KGF1 and FAC1 "<<Frame.Count<<" rigs, "<<Count<<" vertices, "
             <<Shown<<" visible, seven fitted facial movements per rig.\n";
}
