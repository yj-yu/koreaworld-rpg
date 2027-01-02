#include "../apps/unreal/Source/KOOPWorld/Public/KoopSea.h"
#include <cassert>
#include <cmath>
#include <cstdio>
#include <limits>
#include <vector>

int main()
{
    using namespace KoopSea;
    static_assert(Bytes(101)==40804 && Bytes(301)==362404);
    assert(Bytes(-1)==0 && Bytes(300)==0 && Bytes(0)==0);
    Field source;
    assert(source.At(0,0).Coast==0);
    for (int n : {101,301})
    {
        const auto size=Bytes(n);
        std::vector<std::uint8_t> b(size);
        assert(std::fread(b.data(),1,size,stdin)==size);
        assert(!source.Open(n,nullptr,size));
        assert(!source.Open(n,b.data(),size-1));
        assert(!source.Open(n,b.data(),size+1));
        assert(source.Open(n,b.data(),size));
        const int start=(n-101)/2;
        for (int j=0;j<n;j++) for (int i=0;i<n;i++)
        {
            const Sample s=source.At((start-j)*1000.,(i-start)*1000.);
            const auto* p=b.data()+4*(i+n*j);
            const double water=p[0]<=168 ? .5*p[0]-24. : 60.*std::pow(2.,(p[0]-168)/16.);
            assert(std::fabs(s.Metres-water)<.00025);
            assert(std::lround(s.Surge*255.)==p[1] && std::lround(s.Sand*255.)==p[2]);
            assert(std::lround((s.Coast-1.f)*255.)==p[3]);
            if (p[3]==0 || p[3]==255) assert(s.Coast==(p[3]==255 ? 2.f : 1.f));
        }
        assert(!source.At(std::numeric_limits<double>::quiet_NaN(),0).Coast);
        assert(!source.At(0,std::numeric_limits<double>::infinity()).Coast);
        assert(!source.At(0,(n-start)*1000.).Coast);
        assert(!source.At((start+1)*1000.,0).Coast);
        assert(source.At(start*1000.+.01,-start*1000.-.01).Coast>=1);
        // 254 is now the valid 385 m ring. Enumerate all valid and
        // malformed values, using rational cell centres in 5 m units.
        bool Share[256]={};
        Share[0]=Share[255]=true;
        for (int d=1;d<80;d+=2)
        {
            const int Value=(255*d*d*(240-2*d)+256000)/512000;
            Share[Value<2 ? 2 : Value]=true;
        }
        assert(Share[254] && !Share[1]);
        for (int v=0;v<256;++v)
        {
            b.back()=std::uint8_t(v);
            assert(source.Open(n,b.data(),size)==Share[v]);
            if (Share[v])
                assert(std::lround((source.At((start+1-n)*1000.,(n-1-start)*1000.).Coast-1.f)*255.)==v);
            else assert(!source.At(0,0).Coast);
        }
    }
    return std::getchar()==EOF ? 0 : 1;
}
