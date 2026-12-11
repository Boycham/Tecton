"""
Exports the outside of the two seeds from the project CAD as small GLB files for the website's 3D scenes.

  cicada.glb  Footed Slim with slot-in fins (cad/footed_slot.py): foot, bolt spike, tube, cap, four fins, O-ring,
              set screws and the wire antenna. Internals are left out (they cannot be seen and the site does not show them).
  onyx.glb    Rubble Puck (cad/puck.py): the two shells as one closed outside skin, the three double-ended points,
              their ring magnets and the clamp-screw heads.

Units metres, y up. Cicada: origin on the ground line (underside of the foot), spike down. Onyx: origin at the centre,
faces at y = +-0.023.

Normals are smooth inside each CAD face and creased between faces, so the files need no normal maps.

Run:  python export_seeds.py <cad_dir> <out_dir>     (needs cadquery, numpy, trimesh)
Then: sh lighten.sh <out_dir>/cicada.glb ../../models/cicada.glb (and the same for onyx) to thin them for the site.
"""
import sys, os, math, json
import numpy as np

CAD, OUT = sys.argv[1], sys.argv[2]
sys.path.insert(0, CAD)
os.makedirs(OUT, exist_ok=True)
import cadquery as cq
from cadquery import Vector as V
from OCP.BRep import BRep_Tool
from OCP.TopLoc import TopLoc_Location
from OCP.TopAbs import TopAbs_REVERSED
import trimesh
import slim as S, footed as F, footed_p75 as P, footed_slot as T
import puck as K


def face_mesh(shape, tol, ang):
    """Triangles of a CAD shape with per-face smooth normals. Returns (verts, normals, tris)."""
    shape.mesh(tol, ang)
    vs, ns, ts = [], [], []
    off = 0
    for f in shape.Faces():
        loc = TopLoc_Location()
        poly = BRep_Tool.Triangulation_s(f.wrapped, loc)
        if poly is None:
            continue
        tr = loc.Transformation()
        n = poly.NbNodes()
        v = np.array([[p.X(), p.Y(), p.Z()] for p in (poly.Node(i).Transformed(tr) for i in range(1, n + 1))], float)
        t = np.array([poly.Triangle(i).Get() for i in range(1, poly.NbTriangles() + 1)], int) - 1
        if f.wrapped.Orientation() == TopAbs_REVERSED:
            t = t[:, [0, 2, 1]]
        # angle-weighted vertex normals inside this face
        nn = np.zeros_like(v)
        a, b, c = v[t[:, 0]], v[t[:, 1]], v[t[:, 2]]
        fn = np.cross(b - a, c - a)
        ln = np.linalg.norm(fn, axis=1)
        keep = ln > 1e-12
        t, fn, ln = t[keep], fn[keep], ln[keep]
        fn /= ln[:, None]
        for k in range(3):
            p0, p1, p2 = v[t[:, k]], v[t[:, (k + 1) % 3]], v[t[:, (k + 2) % 3]]
            e1, e2 = p1 - p0, p2 - p0
            e1 /= np.linalg.norm(e1, axis=1)[:, None] + 1e-30
            e2 /= np.linalg.norm(e2, axis=1)[:, None] + 1e-30
            w = np.arccos(np.clip((e1 * e2).sum(1), -1, 1))
            np.add.at(nn, t[:, k], fn * w[:, None])
        nn /= np.linalg.norm(nn, axis=1)[:, None] + 1e-30
        vs.append(v); ns.append(nn); ts.append(t + off)
        off += n
    return np.concatenate(vs), np.concatenate(ns), np.concatenate(ts)


def wire(pts, r, n=10):
    """Straight round wire through pts (z-up mm), with a rounded tip. Returns (v, n, t)."""
    p0, p1 = np.array(pts[0], float), np.array(pts[-1], float)
    ax = (p1 - p0) / np.linalg.norm(p1 - p0)
    a = np.array([1.0, 0, 0]); u = np.cross(ax, a); u /= np.linalg.norm(u); w = np.cross(ax, u)
    v, nn, t = [], [], []
    for c in (p0, p1):
        for k in range(n):
            th = 2 * math.pi * k / n
            d = math.cos(th) * u + math.sin(th) * w
            v.append(c + r * d); nn.append(d)
    for k in range(n):
        a_, b_ = k, (k + 1) % n
        t += [(a_, b_, a_ + n), (b_, b_ + n, a_ + n)]
    tip = len(v); v.append(p1 + ax * r * 0.8); nn.append(ax)
    for k in range(n):
        t.append((n + k, n + (k + 1) % n, tip))
    return np.array(v), np.array(nn), np.array(t)


class Model:
    def __init__(self):
        self.groups = {}      # material -> [v, n, t]

    def add(self, mat, vnt):
        self.groups.setdefault(mat, []).append(vnt)

    def add_shape(self, mat, shape, tol=0.06, ang=0.22):
        self.add(mat, face_mesh(shape, tol, ang))

    def write(self, path, mats, xform):
        sc = trimesh.Scene()
        tris = 0
        for mat, parts in self.groups.items():
            off = 0; V_, N_, T_ = [], [], []
            for v, n, t in parts:
                V_.append(v); N_.append(n); T_.append(t + off); off += len(v)
            v, n, t = np.concatenate(V_), np.concatenate(N_), np.concatenate(T_)
            v, n = xform(v, n)
            col, metal, rough = mats[mat]
            m = trimesh.Trimesh(vertices=v, faces=t, vertex_normals=n, process=False)
            m.visual = trimesh.visual.TextureVisuals(material=trimesh.visual.material.PBRMaterial(
                name=mat, baseColorFactor=col, metallicFactor=metal, roughnessFactor=rough))
            sc.add_geometry(m, node_name=mat, geom_name=mat)
            tris += len(t)
            print(f"  {mat:10s} {len(v):6d} verts {len(t):6d} tris")
        sc.export(path)
        print(path, tris, "tris", os.path.getsize(path), "bytes")


def hexc(h):
    h = h.lstrip('#')
    return [int(h[i:i + 2], 16) for i in (0, 2, 4)] + [255]


# ------------------------------------------------------------------ Cicada
def cicada():
    m = Model()
    m.add_shape("petg", P.foot(), 0.05, 0.2)
    m.add_shape("petg", T.cap(), 0.05, 0.2)
    m.add_shape("steel", P.bolt(), 0.04, 0.2)
    m.add_shape("alu", F.tube(), 0.04, 0.16)
    for f in T.fins():
        m.add_shape("fin", f, 0.08, 0.3)
    m.add_shape("rubber", cq.Solid.makeTorus(S.TUBE_OD / 2 + 0.8, 0.95, V(0, 0, F.GROOVE_Z), V(0, 0, 1)), 0.06, 0.7)
    for a in F.BOSS_ANGLES:
        x0 = F.CAP_BORE / 2 - 0.1
        scr = S.xcyl(1.5, x0, x0 + 8.0, 0, F.SETSCREW_Z)
        hx = cq.Workplane("YZ").workplane(offset=x0 + 8.0 - 1.6).center(0, F.SETSCREW_Z).polygon(6, 1.5 / math.cos(math.pi / 6)).extrude(2).val()
        m.add_shape("steel", scr.cut(hx).rotate(V(0, 0, 0), V(0, 0, 1), a), 0.03, 0.4)
    # antenna: the wire leaves the cap top and stands straight up (22 AWG; drawn at its real 78 mm from the braid end)
    m.add("ant", wire([(0, S.ANT_Y, F.CAP_TOP - 0.5), (0, S.ANT_Y, 196.0 + 78.0)], 0.8))
    mats = {"petg": (hexc('#2b3036'), 0.0, 0.62), "steel": (hexc('#565b62'), 1.0, 0.42), "alu": (hexc('#b9bec4'), 1.0, 0.36),
            "fin": (hexc('#e8572a'), 0.0, 0.55), "rubber": (hexc('#15181b'), 0.0, 0.8), "ant": (hexc('#c9ccd0'), 1.0, 0.4)}

    def xf(v, n):   # z-up mm, ground z = 50  ->  y-up m, ground y = 0
        v = np.stack([v[:, 0], v[:, 2] - F.FOOT_Z0, -v[:, 1]], 1) / 1000.0
        n = np.stack([n[:, 0], n[:, 2], -n[:, 1]], 1)
        return v, n
    m.write(os.path.join(OUT, "cicada.glb"), mats, xf)
    return {"spike_m": (F.FOOT_Z0 - P.POINT_Z) / 1000, "cap_top_m": (F.CAP_TOP - F.FOOT_Z0) / 1000,
            "antenna_top_m": (196.0 + 78.0 - F.FOOT_Z0) / 1000, "foot_r_m": None, "fin_span_m": T.FIN_SPAN / 1000}


# ------------------------------------------------------------------ Onyx
def onyx():
    m = Model()
    c = (K.R_OUT - K.CORNER, K.HALF_T - K.CORNER)
    half = K.revolve([(0, 0), (K.R_OUT, 0), (K.R_OUT, c[1]), ("arc", K.arc_mid(c, K.CORNER, 0, 90), (c[0], K.HALF_T)), (0, K.HALF_T)])
    a = half
    b = half
    for (x, y) in K.FEET:
        a = a.cut(K.foot_holes(x, y)); b = b.cut(K.foot_holes(x, y))
    for (x, y) in K.SCREWS:
        b = b.cut(cq.Solid.makeCone(1.7, K.CSK_D / 2 + 0.05, (K.CSK_D / 2 - 1.7) + 0.05,
                                    V(x, y, K.HALF_T - (K.CSK_D / 2 - 1.7)), V(0, 0, 1)))
    # a hairline at the seam, as on the printed shells
    seam = K.ring(K.R_OUT + 1, K.R_OUT - 0.25, -0.01, 0.2)
    a = a.cut(seam)
    b = K.zmirror(b)
    m.add_shape("shell", a, 0.05, 0.24)
    m.add_shape("shell", b, 0.05, 0.24)
    for (x, y) in K.FEET:
        m.add_shape("steel", K.rod(x, y), 0.03, 0.3)
        m.add_shape("magnet", K.magnets(x, y), 0.03, 0.3)
    for (x, y) in K.SCREWS:   # countersunk M3 heads, just under shell B's face
        h = K.CSK_D / 2 - 1.7
        head = cq.Solid.makeCone(1.7, K.CSK_D / 2, h, V(x, y, K.HALF_T - h - 0.15), V(0, 0, 1))
        sock = cq.Workplane("XY").workplane(offset=K.HALF_T - 1.2).center(x, y).polygon(6, 2.0 / math.cos(math.pi / 6)).extrude(2).val()
        m.add_shape("magnet", K.zmirror(head.cut(sock)), 0.03, 0.4)
    mats = {"shell": (hexc('#e8572a'), 0.0, 0.5), "steel": (hexc('#8a9098'), 1.0, 0.32), "magnet": (hexc('#3a3e44'), 1.0, 0.45)}

    def xf(v, n):   # z-up mm  ->  y-up m (face A up)
        v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1) / 1000.0
        n = np.stack([n[:, 0], n[:, 2], -n[:, 1]], 1)
        return v, n
    m.write(os.path.join(OUT, "onyx.glb"), mats, xf)
    return {"radius_m": K.R_OUT / 1000, "half_thickness_m": K.HALF_T / 1000, "corner_m": K.CORNER / 1000,
            "tip_y_m": K.TIP_Z / 1000, "feet_m": [[x / 1000, -y / 1000] for (x, y) in K.FEET]}


if __name__ == "__main__":
    info = {"cicada": cicada(), "onyx": onyx()}
    json.dump(info, open(os.path.join(OUT, "seeds.json"), "w"), indent=1)
    print(json.dumps(info))
