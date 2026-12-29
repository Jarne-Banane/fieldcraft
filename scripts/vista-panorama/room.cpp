// Architectural stills and equirectangular panoramas in the same world coordinates.
#include "common.h"
struct UV {
  float u, v;
};
struct Face {
  float m;
  V albedo, a;
  UV ua;
  V b;
  UV ub;
  V c;
  UV uc;
};
static_assert(sizeof(Face) == 19 * sizeof(float));
vector<Face> faces;
Tex art[4];
RTCDevice device;
RTCScene scene;

float ground(float x, float y) {
  float r = max(fabs(x) - 18, fabs(y) - 45);
  return -2.74f +
         curve(r / 18) * (.8f * noise(x * .07f, y * .07f) + 2 * noise(x * .025f, y * .025f) - 1.4f) -
         .055f * max(0.f, r - 37);
}
void tri(V a, V b, V c, int col, float tag) { faces.push_back({tag, srgb(col), a, {}, b, {}, c, {}}); }
void plant(V a, V b, V c, int col, int t) {
  if (abs(a.x) < 19 && a.y > -48 && a.y < 14)
    return;
  tri(a, b, c, col, 1);
}
// The panorama renderer applies its own court exclusion in plant().
constexpr int idx = 0;
#include "scrub.h"

void setup() {
  ifstream f("room/vertices.bin", ios::binary | ios::ate);
  faces.resize(size_t(f.tellg()) / sizeof(Face));
  f.seekg(0);
  f.read((char *)faces.data(), faces.size() * sizeof(Face));
  for (int i = 0; i < 4; i++)
    art[i].load("room/" + to_string(i + 6));
  sky.load("maps/dawn");
  dirt.load("maps/earth");
  scrub(36, 39, 827);
  auto pt = [](float x, float y) {
    x *= .69f + .000027f * x * x;
    y *= .69f + .000027f * y * y;
    return V(x, y, ground(x, y));
  };
  for (int j = -155; j < 155; j++)
    for (int i = -155; i < 155; i++) {
      V a = pt(i, j), b = pt(i + 1, j), c = pt(i + 1, j + 1), d = pt(i, j + 1);
      tri(a, b, c, 0xffffff, 2);
      tri(a, c, d, 0xffffff, 2);
    }
  V tipi(-39, -73, -2.74);
  for (int i = 0; i < 10; i++) {
    V rad = terre::dir(.62831853f * i), a = tipi + rad * 8.6f,
      b = tipi - rad * 2.4f + V(.1f, 0, 19 + randv(i, 1));
    V u = unit(cross(rad, V(0, 0, 1))), v = unit(cross(b - a, u));
    auto rim = [&](int j) { return u * (.18f * cosf(.785398f * j)) + v * (.18f * sinf(.785398f * j)); };
    for (int j = 0; j < 8; j++) {
      V p = rim(j), q = rim(j + 1);
      tri(a + p, a + q, b + p, 0x936540, 21);
      tri(b + p, a + q, b + q, 0x936540, 21);
    }
  }
  device = rtcNewDevice("threads=4");
  scene = rtcNewScene(device);
  auto g = rtcNewGeometry(device, RTC_GEOMETRY_TYPE_TRIANGLE);
  int n = faces.size();
  V *v = (V *)rtcSetNewGeometryBuffer(g, RTC_BUFFER_TYPE_VERTEX, 0, RTC_FORMAT_FLOAT3, 12, n * 3);
  int *ix = (int *)rtcSetNewGeometryBuffer(g, RTC_BUFFER_TYPE_INDEX, 0, RTC_FORMAT_UINT3, 12, n);
  for (auto &t : faces) {
    *v++ = t.a;
    *v++ = t.b;
    *v++ = t.c;
  }
  iota(ix, ix + n * 3, 0);
  rtcCommitGeometry(g);
  rtcAttachGeometry(scene, g);
  rtcReleaseGeometry(g);
  rtcCommitScene(scene);
}
bool blocked(V p, V d, float reach) {
  RTCRay r = {p.x, p.y, p.z, .003f, d.x, d.y, d.z, 0, reach, 1, 0, 0};
  rtcOccluded1(scene, &r);
  return r.tfar < 0;
}
thread_local unsigned seed = 41;
float randf() {
  seed ^= seed << 13;
  seed ^= seed >> 17;
  seed ^= seed << 5;
  return seed * 2.3283064e-10f;
}
V sphere() {
  float a = randf() * 6.2831853f, z = randf() * 2 - 1, r = sqrtf(max(0.f, 1 - z * z));
  return {r * cosf(a), r * sinf(a), z};
}
// On the open deck, blend to clear sky high above the limited horizon plate.
bool openSky = false;
V horizon(V d) {
  float u = .415f + .54f * sinf(atan2f(d.x, -d.y) + .14f);
  float v = .712f - asinf(d.z) / 1.16f;
  if (openSky && u < .105f)
    u = .105f * expf((u - .105f) / .105f);
  if (openSky)
    u = max(.002f, u);
  V env = sky.get(u, v);
  return lerp(env, V(.13, .16, .27), curve(openSky ? (.21f - v) * 4.8f : -v)) * 1.5f;
}
struct Light {
  V p;
  float watt;
};
Light lamps[] = {{{-15, 7, 4.4}, 1.8},   {{1.7, -4.8, 5.4}, 3},      {{8.6, 7.44, 6.57}, 3},
                 {{14.7, 5.46, 8.4}, 5}, {{10.7, 2.06, 3.94}, 1.45}, {{15.3, 2.06, 3.94}, 1.45},
                 {{-.8, 7, 4.4}, 1.25},  {{3.2, 7, 4.4}, 1.2}};
V trace(V cam, V d, int depth = 0) {
  RTCRayHit hit{};
  hit.ray = {cam.x, cam.y, cam.z, .003f, d.x, d.y, d.z, 0, 320, 1, 0, 0};
  hit.hit.geomID = RTC_INVALID_GEOMETRY_ID;
  rtcIntersect1(scene, &hit);
  if (hit.hit.geomID == RTC_INVALID_GEOMETRY_ID)
    return horizon(d);
  auto &f = faces[hit.hit.primID];
  int m = f.m;
  V n = unit(V(hit.hit.Ng_x, hit.hit.Ng_y, hit.hit.Ng_z));
  if (dot(n, d) > 0)
    n = n * (-1);
  V p = cam + d * hit.ray.tfar + n * .003f;
  if (m == 12 && depth == 0)
    return trace(p, d - n * (2 * dot(n, d)), 1) * .91f;
  if (m == 11)
    return V(3, 1.86, .87);
  V a = f.albedo;
  if (m >= 26 && m <= 29) {
    float u = hit.hit.u, v = hit.hit.v, w = 1 - u - v;
    a = art[m - 26].get(f.ua.u * w + f.ub.u * u + f.uc.u * v, f.ua.v * w + f.ub.v * u + f.uc.v * v);
  } else if (m == 2)
    a = dirt.wrap(p.x * .047f, p.y * .047f) * .47f + dirt.wrap(p.y * .19f, p.x * .19f) * .29f;
  else if (m == 21 || m == 23) {
    float x = p.x + .05f * p.y, y = p.y + .03f * noise(p.x * .85, p.y * 2) + p.z;
    if (abs(n.x) > .8f)
      x = p.z, y = p.y;
    float fib = noise(x * 1.1f, y * 50.f);
    a = a * (.68f + .35f * fib + .29f * noise(x * .47f, y * 20.f));
  } else if (m >= 20 && m <= 25)
    a = a * (.9f + .2f * noise((p.x + p.z) * 32, (p.y - p.z) * 32));
  bool outside = p.y < -8.39 || p.y > 8.33 || fabs(p.x) > 16.32;
  V dir = unit(n + sphere());
  bool ao = blocked(p, dir, 3.6f);
  V lum = V(1, .94, .87) * ((.29f + .46f * (!ao)) * (1 + .16f * n.z));
  if (outside)
    lum = V(.85, .9, 1) * ((.21f + .40f * (!ao)) * (1 + .3f * n.z));
  V sun = unit(V(-.48, -1, .38) + sphere() * .017f);
  if (dot(sun, n) > 0 && !blocked(p, sun, 78))
    lum = lum + V(1, .66, .37) * (dot(n, sun) * (outside ? 1.75f : 2.26f));
  if (!outside) {
    if (!ao && !blocked(p, dir, 27))
      lum = lum + V(.87, .92, 1) * 1.8f;
    for (auto &l : lamps) {
      V r = l.p - p;
      float q = dot(r, r);
      if (q > 62 || dot(n, r) <= 0)
        continue;
      float dist = sqrtf(q);
      if (!blocked(p, unit(r + sphere() * .12f), dist - .3f))
        lum = lum + V(1, .66, .34) * (l.watt * dot(n, r) / (dist * (.82f + q)));
    }
  }
  V rgb = a * lum;
  if (hit.ray.tfar > 60)
    rgb = lerp(rgb, horizon(d), curve((hit.ray.tfar - 60.f) / 145));
  return rgb;
}
int main(int argc, char **argv) {
  if (argc != 5)
    return 1;
  setup();
  int i = atoi(argv[1]), w = atoi(argv[2]), h = atoi(argv[3]), spp = atoi(argv[4]);
  V from[] = {{-8.7, -3, 4.6}, {7.1, -6.1, 4.4}, {8.9, 3.55, 4.5}, {-2, -11, 4.5}};
  V target[] = {{1.4, 1.92, 4.14}, {12.6, 1.1, 3.3}, {10.2, 6.6, 3.93}, {-9, -34, 2.6}};
  // Step away from the tall wardrobe so the bedroom can be viewed in all directions.
  if (i == 1 && w == 2 * h)
    from[1] = {8.64, -4.9, 4.45};
  openSky = i == 3 && w == 2 * h;
  if (openSky)
    from[3] = {-2.15, -14.96, 4.60};
  V cam = from[i], f = unit(target[i] - cam), r = unit(cross(f, V(0, 0, 1))), up = cross(r, f);
  vector<unsigned char> buf(w * h * 3);
#pragma omp parallel for schedule(dynamic, 4)
  for (int y = 0; y < h; y++) {
    seed = 80941 + y * 1923987u;
    for (int x = 0; x < w; x++) {
      V col;
      for (int s = 0; s < spp; s++) {
        float u = (x + randf()) / w - .5f, t = .5f - (y + randf()) / h;
        V d = unit(f * .55f + r * u + up * (t * h / w));
        if (w == h * 2) {
          float yaw = u * 6.2831853f, a = t * 3.1415927f;
          d = V(sinf(yaw) * cosf(a), cosf(yaw) * cosf(a), sinf(a));
        }
        col = col + trace(cam, d);
      }
      auto tone = [&](float c) {
        c = c / spp * 1.24f;
        if (c > .63f)
          c = .63f + .37f * (1 - expf((.63f - c) / .37f));
        return (unsigned char)(255 * sqrtf(sat(c - .005f)));
      };
      size_t id = (y * w + x) * 3;
      buf[id] = tone(col.x);
      buf[id + 1] = tone(col.y);
      buf[id + 2] = tone(col.z);
    }
  }
  fwrite(buf.data(), 1, buf.size(), stdout);
}
