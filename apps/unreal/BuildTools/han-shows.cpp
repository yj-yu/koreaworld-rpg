#include "../Source/KOOPWorld/Public/KoopHanShow.h"

#include <cassert>
#include <cstring>
#include <fstream>
#include <iostream>
#include <vector>

using namespace KoopHanShow;

// Read the real compressed rows the JS exporter handed to World.json.
int main(int Argc,char** Argv)
{
    assert(Argc==2);
    std::ifstream In(Argv[1],std::ios::binary);
    assert(In);
    Index Lines=0,Jets=0,Refined=0;
    while (In.peek()!=std::char_traits<char>::eof())
    {
        std::int32_t Header[5];
        In.read(reinterpret_cast<char*>(Header),sizeof(Header));
        const auto X=Header[0],Z=Header[1];
        const auto N=Index(Header[2]),M=Index(Header[3]),Size=Index(Header[4]);
        assert(In && Size && Size<=LineBytes*TileLimit);
        std::vector<Byte> Bytes(Size);
        In.read(reinterpret_cast<char*>(Bytes.data()),Size);
        View Rows;
        assert(In && Rows.Open(Bytes.data(),Size,X,Z,N,M));
        Index Total=0;
        std::vector<bool> Touched(Rows.Vertices());
        Rows.Triangles([&](Index A,Index B,Index C){
            for (Index I:{A,B,C})
            {
                assert(I<Rows.Vertices());
                const Index Width=N ? (N+1)*(Rows.Steps()+1) : 4u;
                assert(I/Width==A/Width);
                Touched[I]=true;
            }
            assert(A!=B && B!=C && A!=C);
            Total+=3;
        });
        for (bool V:Touched) assert(V);
        assert(Total==Rows.Indices());
        if (N)
        {
            assert(Rows.Steps()==3*M && Total==12*N*Rows.Steps());
            Jets+=2*N;
            Refined+=Total/3;
        }
        else Lines+=Rows.Count;
        assert(!Rows.Open(Bytes.data(),Size-1,X,Z,N,M) && !Rows.Count);
        assert(!Rows.Open(Bytes.data(),Size,X+1,Z,N,M));
        assert(!Rows.Open(Bytes.data(),Size,X,Z+1,N,M));
        assert(!Rows.Open(Bytes.data(),Size,X,Z,NozzleLimit+1,2));
        std::memset(Bytes.data()+(N ? 12 : 24),255,4);
        assert(!Rows.Open(Bytes.data(),Size,X,Z,N,M));
    }
    assert(Lines && Jets);
    std::cout<<"[PASS] "<<Lines<<" light strips, "<<Jets<<" nozzles, "<<Refined<<" spray triangles\n";
}
