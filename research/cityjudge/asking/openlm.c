/* The inner loops of openlm.py that are not matrix products. Compiled on first use:
   gcc -Ofast -march=native -fopenmp -fPIC -c openlm.c && gcc -shared openlm.o -o openlm.so -l:libmkl_rt.so.3 -l:libiomp5.so -lmvec -lm */
#include <immintrin.h>
#include <math.h>
#include <omp.h>
#include <stdint.h>
#include <stdlib.h>
#include <string.h>

typedef uint16_t u16;
void cblas_sgemm(int, int, int, int, int, int, float, const float *, int, const float *, int, float, float *, int);

/* float32 to bfloat16, rounding half to even; minus: y holds what is left of x after the first rounding */
void half(const float *x, u16 *y, long n) {
#pragma omp parallel for schedule(static)
    for (long b = 0; b < n; b += 1 << 16) {
        long e = b + (1 << 16) < n ? b + (1 << 16) : n, i = b;
        for (; i + 32 <= e; i += 32)
            _mm512_storeu_si512(y + i, (__m512i)_mm512_cvtne2ps_pbh(_mm512_loadu_ps(x + i + 16), _mm512_loadu_ps(x + i)));
        if (i < e) {
            float t[32] = {0};
            u16 o[32];
            memcpy(t, x + i, (e - i) * 4);
            _mm512_storeu_si512(o, (__m512i)_mm512_cvtne2ps_pbh(_mm512_loadu_ps(t + 16), _mm512_loadu_ps(t)));
            memcpy(y + i, o, (e - i) * 2);
        }
    }
}

/* y = x / rms(x) * scale, row by row */
void norm(const float *x, const float *scale, float *y, long n, long d) {
#pragma omp parallel for schedule(static)
    for (long i = 0; i < n; i++) {
        const float *a = x + i * d;
        float *o = y + i * d, s = 0;
        for (long j = 0; j < d; j++) s += a[j] * a[j];
        s = 1.0f / sqrtf(s / d + 1e-6f);
        for (long j = 0; j < d; j++) o[j] = a[j] * s * scale[j];
    }
}

static inline float gelu(float a) { return 0.5f * a * (1.0f + tanhf(0.7978845608028654f * (a + 0.044715f * a * a * a))); }

/* gelu(first half of the row) * second half */
void gated(const float *g, float *y, long n, long h) {
#pragma omp parallel for schedule(static)
    for (long i = 0; i < n; i++) {
        const float *a = g + 2 * i * h, *b = a + h;
        float *o = y + i * h;
        for (long j = 0; j < h; j++) o[j] = gelu(a[j]) * b[j];
    }
}

void curve(float *x, long n) {
#pragma omp parallel for schedule(static)
    for (long i = 0; i < n; i++) x[i] = gelu(x[i]);
}

/* turns x [n, heads, size] in place by the position of the token; c, s: [positions, size / 2] */
void rope(float *x, const int *pos, const float *c, const float *s, long n, long heads, long size) {
#pragma omp parallel for schedule(static)
    for (long i = 0; i < n; i++) {
        const float *C = c + pos[i] * (size / 2), *S = s + pos[i] * (size / 2);
        for (long h = 0; h < heads; h++) {
            float *p = x + (i * heads + h) * size, *q = p + size / 2;
            for (long j = 0; j < size / 2; j++) {
                float a = p[j], b = q[j];
                p[j] = a * C[j] - b * S[j];
                q[j] = b * C[j] + a * S[j];
            }
        }
    }
}

/* Attention inside trees that share a beginning of n0 tokens. first[t]..first[t+1]: tokens of tree t. sees[t]: [n, n] bytes.
   q [n, heads, size]; k, v [n, kv, size]; k0, v0 [n0, kv, size]; pos0, pos: positions; only tokens nearer than window count. */
void attend(const float *q, const float *k, const float *v, const float *k0, const float *v0, const int *pos, long n0, const long *first,
            const uint8_t **sees, long trees, long heads, long kv, long size, long window, float *out) {
#pragma omp parallel for collapse(2) schedule(dynamic)
    for (long t = 0; t < trees; t++)
        for (long h = 0; h < heads; h++) {
            long a = first[t], n = first[t + 1] - a, m = n0 + n, g = h / (heads / kv);
            float *Q = malloc((n * size + 2 * m * size + n * m + n * size) * 4), *K = Q + n * size, *V = K + m * size, *Z = V + m * size, *O = Z + n * m;
            for (long i = 0; i < n; i++) memcpy(Q + i * size, q + ((a + i) * heads + h) * size, size * 4);
            for (long i = 0; i < n0; i++) {
                memcpy(K + i * size, k0 + (i * kv + g) * size, size * 4);
                memcpy(V + i * size, v0 + (i * kv + g) * size, size * 4);
            }
            for (long i = 0; i < n; i++) {
                memcpy(K + (n0 + i) * size, k + ((a + i) * kv + g) * size, size * 4);
                memcpy(V + (n0 + i) * size, v + ((a + i) * kv + g) * size, size * 4);
            }
            cblas_sgemm(101, 111, 112, n, m, size, 1.0f, Q, size, K, size, 0.0f, Z, m);
            for (long i = 0; i < n; i++) {
                float *z = Z + i * m, top = -1e30f, sum = 0;
                const uint8_t *s = sees[t] + i * n;
                int here = pos[a + i];
                for (long j = 0; j < n0; j++) if (here - j >= window) z[j] = -1e30f;
                for (long j = 0; j < n; j++) z[n0 + j] = s[j] && here - pos[a + j] < window ? z[n0 + j] : -1e30f;
                for (long j = 0; j < m; j++) top = z[j] > top ? z[j] : top;
                for (long j = 0; j < m; j++) z[j] = z[j] > -1e29f ? expf(z[j] - top) : 0.0f;
                for (long j = 0; j < m; j++) sum += z[j];
                sum = 1.0f / sum;
                for (long j = 0; j < m; j++) z[j] *= sum;
            }
            cblas_sgemm(101, 111, 111, n, size, m, 1.0f, Z, m, V, size, 0.0f, O, size);
            for (long i = 0; i < n; i++) memcpy(out + ((a + i) * heads + h) * size, O + i * size, size * 4);
            free(Q);
        }
}

/* rows of a table, and adding rows back where they belong (no row twice) */
void take(const u16 *h, const long *t, u16 *o, long n, long d) {
#pragma omp parallel for schedule(static) if (n > 64)
    for (long i = 0; i < n; i++) memcpy(o + i * d, h + t[i] * d, d * 2);
}

void put(const float *y, const long *t, const float *s, float *o, long n, long d) {
#pragma omp parallel for schedule(static) if (n > 64)
    for (long i = 0; i < n; i++)
        for (long j = 0; j < d; j++) o[t[i] * d + j] += y[i * d + j] * s[i];
}

/* log-probabilities of the tokens ids from capped scores, z [n, words] is overwritten */
void chances(float *z, long n, long words, float cap) {
#pragma omp parallel for schedule(static)
    for (long i = 0; i < n; i++) {
        float *a = z + i * words, top = -1e30f;
        double sum = 0;
        for (long j = 0; j < words; j++) {
            a[j] = tanhf(a[j] / cap) * cap;
            top = a[j] > top ? a[j] : top;
        }
        for (long j = 0; j < words; j++) sum += expf(a[j] - top);
        float l = top + (float)log(sum);
        for (long j = 0; j < words; j++) a[j] -= l;
    }
}
