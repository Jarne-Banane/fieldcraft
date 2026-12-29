// Reuse the Fieldcraft film renderer vector math and linear-light webp sampler.
#include <bits/stdc++.h>
#include <embree4/rtcore.h>
#include <omp.h>
using namespace std;
extern "C" unsigned char *WebPDecodeRGB(const unsigned char *, size_t, int *, int *);
struct V {
  float x, y, z;
  V(float x = 0, float y = 0, float z = 0) : x(x), y(y), z(z) {}
  V operator+(V b) const { return {x + b.x, y + b.y, z + b.z}; }
  V operator-(V b) const { return {x - b.x, y - b.y, z - b.z}; }
  V operator*(V b) const { return {x * b.x, y * b.y, z * b.z}; }
  V operator*(float f) const { return {x * f, y * f, z * f}; }
  V operator/(float f) const { return *this * (1.f / f); }
};
V cross(V a, V b) { return {a.y * b.z - a.z * b.y, a.z * b.x - a.x * b.z, a.x * b.y - a.y * b.x}; }
float dot(V a, V b) { return a.x * b.x + a.y * b.y + a.z * b.z; }
float len(V a) { return sqrtf(dot(a, a)); }
V unit(V a) { return a / max(len(a), 1e-10f); }
float sat(float t) { return max(0.f, min(1.f, t)); }
float curve(float a) {
  a = sat(a);
  return a * a * (3 - 2 * a);
}
V lerp(V a, V b, float t) { return a + (b - a) * t; }
V srgb(int h) {
  V c = V(h >> 16, (h >> 8) & 255, h & 255) / 255.f;
  return c * c;
}
float randv(int x, int y) {
  unsigned v = unsigned(x) * 388167217u + unsigned(y) * 409167523u;
  v = (v ^ (v >> 15)) * 0x45d9f3b;
  return (v ^ (v >> 16)) * (1.f / 4294967296.f);
}
float noise(float x, float y) {
  int i = floorf(x), j = floorf(y);
  float u = curve(x - i), v = curve(y - j);
  return ((1 - u) * randv(i, j) + u * randv(i + 1, j)) * (1 - v) +
         ((1 - u) * randv(i, j + 1) + u * randv(i + 1, j + 1)) * v;
}
struct Tex {
  int w, h;
  vector<V> p;
  void load(string name) {
    ifstream f(name + ".webp", ios::binary);
    vector<unsigned char> b((istreambuf_iterator<char>(f)), {});
    auto data = WebPDecodeRGB(b.data(), b.size(), &w, &h);
    if (!data) {
      cerr << "Missing map: " << name << endl;
      exit(1);
    }
    p.resize(w * h);
    for (int i = 0; i < w * h; i++) {
      V c = V(data[3 * i], data[3 * i + 1], data[3 * i + 2]) / 255;
      p[i] = c * c;
    }
    free(data);
  }
  V get(float x, float y) const {
    float u = sat(x) * (w - 1.001f), v = sat(y) * (h - 1.001f);
    int i = u, j = v;
    const V *a = &p[j * w + i];
    return lerp(lerp(a[0], a[1], u - i), lerp(a[w], a[w + 1], u - i), v - j);
  }
  V wrap(float x, float y) const { return get(x - floorf(x), y - floorf(y)); }
} sky, dirt;
