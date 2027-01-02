#pragma once

#include "KoopLayers.h"
#include <array>
#include <cstdint>
#include <vector>

namespace KoopPosePrefetch
{
// Only forecast package names. No predicted pose or phase reaches a draw.
// A body has the same 48 rows as KGC1 and the original frame.mjs fallback.
struct Plan
{
    static constexpr unsigned Bodies=32;
    static constexpr int Capacity=8;
    static constexpr double Lifetime=.8;
    struct Candidate
    {
        unsigned Body,Row;
        float Score;
    };
    using Mask=std::array<std::uint64_t,Bodies>;
    Mask Seen{},Queued{};
    std::vector<Candidate> Choices;

    void Begin()
    {
        Queued.fill(0);
        Choices.clear();
    }
    void Consider(unsigned Body,unsigned Row,float Phase)
    {
        if (Body>=Bodies || Row>=48 || !(Phase>=0.f && Phase<=1.f)) return;
        Seen[Body]|=std::uint64_t(1)<<Row;
        const bool Slow=Row>=16 && Row<32;
        if (Slow && Phase<.65f) return;
        for (int I=0;I<(Slow?1:2);++I)
        {
            Row=KoopLayers::NextRow(Row);
            const auto Bit=std::uint64_t(1)<<Row;
            if ((Seen[Body]|Queued[Body])&Bit) continue;
            Queued[Body]|=Bit;
            // Aim one sample ahead. A row that is needed right now still
            // uses the direct path, even if an earlier request is pending.
            Choices.push_back({Body,Row,I?1.f-Phase:Phase});
        }
    }
    bool Take(Candidate& Out)
    {
        const Candidate* Best=nullptr;
        for (const auto& C:Choices)
            if (!(Seen[C.Body]&(std::uint64_t(1)<<C.Row)) && (!Best || C.Score<Best->Score)) Best=&C;
        if (!Best) return false;
        Out=*Best;
        // Avoid retry churn on a stopped animation or a missing optional
        // package. A new session starts with a fresh set of body indices.
        Seen[Out.Body]|=std::uint64_t(1)<<Out.Row;
        return true;
    }
};
}
