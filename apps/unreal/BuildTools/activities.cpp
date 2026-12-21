// Host-side tests for the same ACT1 reader and draw path used in UE.
#include "../Source/KOOPWorld/Public/KoopWeather.h"
#include <cassert>
#include <fstream>
#include <iostream>
#include <iterator>
#include <limits>
#include <string>
#include <vector>

using namespace KoopActivity;
using Data=std::vector<Byte>;
static Data File(const std::string& Name)
{
    std::ifstream In(Name,std::ios::binary);
    assert(In);
    return Data(std::istreambuf_iterator<char>(In),{});
}
int main(int Argc,char** Argv)
{
    assert(Argc>=3 && (KoopLayers::Supported(false) & 128u));
    const std::string Dir=std::string(Argv[1])+"/";
    std::size_t Total=0,Tri=0,Instances=0,Malformed=0;
    for (int Test=2;Test<Argc;++Test)
    {
        const auto Path=Dir+Argv[Test];
        auto DataFrame=File(Path+".kwf");
        KoopLayers::Frame F;
        assert(F.Open(DataFrame.data(),DataFrame.size()));
        const auto& Pack=F.Activities;
        assert(Pack.Count>0 && Pack.Count<=64);
        if (Test==2) for (U32 J=0;J<6;++J)
        {
            const auto Packet=File(Dir+"order"+std::to_string(J)+".kwf");
            KoopLayers::Frame Mixed;
            assert(Mixed.Open(Packet.data(),Packet.size()));
            assert(Mixed.Base.State.Mode==1+J%3 && Mixed.HasAir);
            assert(Mixed.Rates[3]==.4f && Mixed.Districts[0]==.95f);
            assert(Mixed.Activities.Length==Pack.Length &&
                !std::memcmp(Mixed.Activities.Source,Pack.Source,Pack.Length));
            const auto Sky=KoopWeather::World(Mixed);
            KoopWeather::Field Rain;
            assert(Rain.Advance(Mixed,0,.01f) && Rain.Fall.X==.625f);
            assert(Mixed.Atmosphere.Opacity==.75f && Sky.Wet==.5f && Sky.Snow==0);
        }
        U32 N=0,M=0;
        std::ofstream Out(Path+".draw",std::ios::binary);
        for (U32 I=0;I<Pack.Count;++I)
        {
            const auto& G=Pack.Groups[I];
            const auto Raw=File(Dir+"Activity_"+std::to_string(G.Id)+".kam");
            Shape Mesh;
            assert(Mesh.Open(Raw.data(),Raw.size()));
            assert(Mesh.Reserve(G,N,M));
            U32 BlockVertices=0,BlockIndices=0;
            const auto Push=[&](U32 K,const Vertex& V)
            {
                assert(K==BlockVertices++);
                assert(Range({V.P[0],V.P[1],V.P[2]},-409600,409600));
                const P Normal{V.N[0],V.N[1],V.N[2]};
                assert(std::abs(KoopLive::Dot(Normal,Normal)-1)<.0001f);
                Out.write(reinterpret_cast<const char*>(&V),sizeof(V));
            };
            const auto Face=[&](U32 X,U32 Y,U32 Z)
            {
                assert(X<BlockVertices && Y<BlockVertices && Z<BlockVertices);
                BlockIndices+=3;
            };
            assert(Mesh.Draw(G,Push,Face));
            assert(BlockVertices==Mesh.DrawVertices()*G.Count && BlockIndices==Mesh.DrawIndices()*G.Count);
            Instances+=G.Count;
            if (Test>2) continue;
            Group Bad=G;
            ++Bad.Bones;
            assert(!Mesh.Draw(Bad,Push,Face));
            Bad=G; Bad.Count=0xffffffffu;
            assert(!Mesh.Draw(Bad,Push,Face));
            Shape Broken;
            assert(!Broken.Open(nullptr,Raw.size()));
            assert(!Broken.Open(Raw.data(),Raw.size()-1) && !Broken.Points);
            for (const std::size_t At : std::vector<std::size_t>{0,4,8,12,16,20,24,28,32,44,56,Raw.size()-4})
            {
                auto ChangeBytes=Raw;
                std::memset(ChangeBytes.data()+At,0xff,4);
                assert(!Broken.Open(ChangeBytes.data(),ChangeBytes.size()) && !Broken.Points);
                ++Malformed;
            }
            if (G.Bones)
            {
                auto Joint=Raw;
                Joint[32+36]=255;
                assert(!Broken.Open(Joint.data(),Joint.size()));
                Joint=Raw;
                std::memset(Joint.data()+32+40,0xff,4);
                assert(!Broken.Open(Joint.data(),Joint.size()));
                Malformed+=2;
            }
            if (G.Targets)
            {
                auto Blend=Raw;
                const std::size_t TargetAt=32+36+(G.Bones?20:0);
                assert(Blend.size()>=TargetAt+4);
                for (std::size_t Byte=0;Byte<4;++Byte) Blend.at(TargetAt+Byte)=0xff;
                assert(!Broken.Open(Blend.data(),Blend.size()));
                ++Malformed;
            }
            const auto Offset=std::size_t(G.Actors-DataFrame.data());
            for (int Shift : {-16,-12,-8,-4,0,12,36,48,56})
            {
                auto Bin=DataFrame;
                std::memset(Bin.data()+Offset+Shift,0xff,4);
                KoopLayers::Frame Invalid;
                assert(!Invalid.Open(Bin.data(),Bin.size()) && !Invalid.Activities.Count);
                ++Malformed;
            }
            for (const auto* Part : {G.Bones?G.Rig:nullptr,G.Targets?G.Weights:nullptr})
            {
                if (!Part) continue;
                auto Bin=DataFrame;
                std::memset(Bin.data()+(Part-DataFrame.data()),0xff,4);
                KoopLayers::Frame Invalid;
                assert(!Invalid.Open(Bin.data(),Bin.size()));
                ++Malformed;
            }
        }
        Out.close();
        assert(Out && N && M);
        Total+=N; Tri+=M/3;
    }
    assert(Malformed>50);
    std::cout<<"ACT1: "<<Instances<<" instances, "<<Total<<" vertices, "<<Tri
        <<" triangles, "<<Malformed<<" malformed inputs rejected.\n";
}
