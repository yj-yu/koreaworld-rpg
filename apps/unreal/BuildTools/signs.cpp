// Read a verified KSG2 header followed by the inflated bytes. The launcher
// handles the platform's zlib implementation before calling this executable.
#include "../Source/KOOPWorld/Public/KoopSigns.h"
#include <cassert>
#include <fstream>
#include <iterator>
#include <vector>

int main(int argc,char** argv)
{
    using namespace KoopSigns;
    using U8=std::uint8_t;
    const U8 Pixels[]={1,2,253,253,3,4,255,255};
    U8 Reduced[2]{};
    Downsample(Reduced,Pixels,4,2);
    assert(Reduced[0]==3 && Reduced[1]==254);
    assert(argc==4);
    std::ifstream Input(argv[1],std::ios::binary);
    std::vector<U8> Bytes{std::istreambuf_iterator<char>(Input),{}};
    const int X=std::stoi(argv[2]),Z=std::stoi(argv[3]);
    Header H;
    assert(!H.Read(Bytes.data(),HeaderBytes,X,Z));
    assert(!H.Read(Bytes.data(),Bytes.size(),X,Z+1));
    assert(H.Read(Bytes.data(),Bytes.size(),X,Z));
    U8* Data=Bytes.data()+HeaderBytes;
    const auto Size=Bytes.size()-HeaderBytes;
    View V;
    assert(!V.Open(H,Data,Size-1,H.Crc));
    assert(!V.Open(H,Data,Size,H.Crc^1));
    assert(V.Open(H,Data,Size,H.Crc));
    std::uint32_t Boards=0,Faces=0;
    V.Each([&](Board B,std::uint32_t At)
    {
        ++Boards;
        assert(At==Boards*16+Faces*44);
        Faces+=B.Count;
        assert(Data+At+44*B.Count<=V.Sheet);
    });
    assert(Boards==H.Signs && Faces==H.Faces);
    for (const std::size_t Offset:{12u,16u+24u,16u+36u})
    {
        U8 Old[4];
        std::memcpy(Old,Data+Offset,4);
        std::memset(Data+Offset,Offset==16+36 ? 255 : 0,4);
        assert(!V.Open(H,Data,Size,H.Crc));
        assert(!V.Data && !V.Count);
        std::memcpy(Data+Offset,Old,4);
    }
    Data[16*Boards+44*Faces+32*Width+32]=0;
    assert(!V.Open(H,Data,Size,H.Crc));
}
