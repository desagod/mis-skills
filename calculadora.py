#!/usr/bin/env python3
"""
Calculadora Desaliens 50/30/20
==============================

Le dices cuánto ganaste y te dice cuánto va a:
  - 50% Vivir
  - 30% Desaliens
  - 20% Invertir  -> CETES (hasta completar el colchón) -> ETF S&P 500 -> cripto (máx 5%)

Uso:
  python3 calculadora.py                     # te pregunta todo
  python3 calculadora.py 15000               # cálculo rápido
  python3 calculadora.py 15000 --factura     # aparta 3% para el SAT antes de repartir
  python3 calculadora.py 15000 --guardar     # calcula y guarda en inversiones.csv
  python3 calculadora.py --resumen           # cómo va tu colchón, ETFs y cripto
  python3 calculadora.py --gastos 8000       # guarda tus gastos mensuales (meta del colchón)
  python3 calculadora.py --casa 1800         # lo que le das a tu casa/mamá cada quincena
  python3 calculadora.py 3000 --extra        # lana extra (show, beat): no descuenta lo de casa
  python3 calculadora.py --fijo gasolina 250 # gasto fijo por quincena que sale de tu 50% de Vivir
  python3 calculadora.py --quitar-fijo dentista  # cuando ese gasto se acaba
  python3 calculadora.py --fijo claude 200 --desaliens  # fijo que sale del 30% de Desaliens
"""

import csv
import json
import sys
from datetime import date
from pathlib import Path

# ---------------- Configuración (cámbiala si quieres) ----------------
PCT_VIVIR = 0.50
PCT_DESALIENS = 0.30
PCT_INVERTIR = 0.20

PCT_SAT = 0.03            # apartado de impuestos si facturas (pregúntale a tu contador)
MESES_COLCHON = 3         # meta del colchón = 3 meses de gastos
PCT_CRIPTO_MAX = 0.05     # cripto nunca más del 5% de todo lo invertido
# ----------------------------------------------------------------------

CARPETA = Path(__file__).resolve().parent
CSV_PATH = CARPETA / "inversiones.csv"
CONFIG_PATH = CARPETA / "config-finanzas.json"

COLUMNAS = [
    "fecha", "ingreso_bruto", "apartado_sat", "aporte_casa", "ingreso_neto",
    "vivir", "desaliens", "invertir",
    "a_cetes", "a_etf", "a_cripto", "notas",
]


def pesos(x: float) -> str:
    return f"${x:,.2f}"


def leer_config() -> dict:
    if CONFIG_PATH.exists():
        try:
            return json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
        except (json.JSONDecodeError, OSError):
            pass
    return {}


def guardar_config(cfg: dict) -> None:
    CONFIG_PATH.write_text(json.dumps(cfg, indent=2, ensure_ascii=False), encoding="utf-8")


def asegurar_csv() -> None:
    if not CSV_PATH.exists() or CSV_PATH.stat().st_size == 0:
        with CSV_PATH.open("w", newline="", encoding="utf-8") as f:
            csv.writer(f).writerow(COLUMNAS)


def num(valor) -> float:
    try:
        return float(str(valor).replace("$", "").replace(",", "").strip() or 0)
    except ValueError:
        return 0.0


def totales() -> dict:
    """Suma lo que llevas metido en cada cosa según inversiones.csv."""
    t = {"ingreso_bruto": 0.0, "vivir": 0.0, "desaliens": 0.0, "invertir": 0.0,
         "a_cetes": 0.0, "a_etf": 0.0, "a_cripto": 0.0, "apartado_sat": 0.0,
         "aporte_casa": 0.0, "filas": 0}
    if not CSV_PATH.exists():
        return t
    with CSV_PATH.open(newline="", encoding="utf-8") as f:
        for fila in csv.DictReader(f):
            t["filas"] += 1
            for k in t:
                if k != "filas":
                    t[k] += num(fila.get(k, 0))
    return t


def calcular(ingreso: float, factura: bool, cfg: dict, con_casa: bool = True) -> dict:
    apartado_sat = round(ingreso * PCT_SAT, 2) if factura else 0.0
    # Lo de casa (mamá) sale primero, antes del 50/30/20
    aporte_casa = 0.0
    if con_casa:
        aporte_casa = round(min(num(cfg.get("aporte_casa", 0)), ingreso - apartado_sat), 2)
    neto = ingreso - apartado_sat - aporte_casa

    vivir = round(neto * PCT_VIVIR, 2)
    desaliens = round(neto * PCT_DESALIENS, 2)
    invertir = round(neto - vivir - desaliens, 2)  # así no se pierden centavos

    t = totales()
    gastos = num(cfg.get("gastos_mensuales", 0))
    meta_colchon = gastos * MESES_COLCHON
    cetes_actual = t["a_cetes"]

    # 1) Colchón en CETES primero
    if meta_colchon <= 0:
        # Sin meta definida: todo a CETES por seguridad hasta que la definas
        a_cetes = invertir
    else:
        falta = max(0.0, meta_colchon - cetes_actual)
        a_cetes = min(invertir, falta)
    a_cetes = round(a_cetes, 2)

    # 2) Lo que sobra va a crecer: ETF + un poquito de cripto (con tope)
    para_crecer = round(invertir - a_cetes, 2)
    a_cripto = 0.0
    if para_crecer > 0 and cfg.get("usar_cripto", True):
        total_despues = t["a_cetes"] + t["a_etf"] + t["a_cripto"] + invertir
        espacio = max(0.0, total_despues * PCT_CRIPTO_MAX - t["a_cripto"])
        a_cripto = round(min(para_crecer * PCT_CRIPTO_MAX, espacio), 2)
    a_etf = round(para_crecer - a_cripto, 2)

    return {
        "fecha": date.today().isoformat(),
        "ingreso_bruto": round(ingreso, 2),
        "apartado_sat": apartado_sat,
        "aporte_casa": aporte_casa,
        "ingreso_neto": round(neto, 2),
        "vivir": vivir,
        "desaliens": desaliens,
        "invertir": invertir,
        "a_cetes": a_cetes,
        "a_etf": a_etf,
        "a_cripto": a_cripto,
        "notas": "",
        "_fijos": (cfg.get("fijos_vivir", {}) if con_casa else {}),
        "_fijos_des": (cfg.get("fijos_desaliens", {}) if con_casa else {}),
        "_meta_colchon": meta_colchon,
        "_cetes_despues": cetes_actual + a_cetes,
    }


def imprimir(r: dict) -> None:
    print()
    print("=" * 46)
    print("   👽  REPARTO DESALIENS 50/30/20")
    print("=" * 46)
    print(f"  Te entró:               {pesos(r['ingreso_bruto'])}")
    if r["apartado_sat"]:
        print(f"  Aparta pa'l SAT (3%):  -{pesos(r['apartado_sat'])}")
    if r["aporte_casa"]:
        print(f"  🏡 Pa' tu casa/mamá:   -{pesos(r['aporte_casa'])}")
    if r["apartado_sat"] or r["aporte_casa"]:
        print(f"  Queda para repartir:    {pesos(r['ingreso_neto'])}")
    print("-" * 46)
    print(f"  🏠 Vivir (50%):         {pesos(r['vivir'])}")
    fijos = r.get("_fijos") or {}
    if fijos:
        for nombre, monto in fijos.items():
            print(f"       ↳ {nombre:<16} -{pesos(num(monto))}")
        libre = r["vivir"] - sum(num(m) for m in fijos.values())
        print(f"       ↳ libre pa' ti:      {pesos(libre)}")
        if libre < 0:
            print("       ⚠️  Tus gastos fijos no caben en tu 50%. Platícalo con Claude.")
    print(f"  👽 Desaliens (30%):     {pesos(r['desaliens'])}")
    fijos_d = r.get("_fijos_des") or {}
    if fijos_d:
        for nombre, monto in fijos_d.items():
            print(f"       ↳ {nombre:<16} -{pesos(num(monto))}")
        libre_d = r["desaliens"] - sum(num(m) for m in fijos_d.values())
        print(f"       ↳ libre Desaliens:   {pesos(libre_d)}")
    print(f"  📈 Invertir (20%):      {pesos(r['invertir'])}")
    print("-" * 46)
    print("  El 20% se mete así:")
    print(f"     • CETES Directo:     {pesos(r['a_cetes'])}")
    print(f"     • ETF S&P 500:       {pesos(r['a_etf'])}")
    print(f"     • BTC/ETH:           {pesos(r['a_cripto'])}")
    print("-" * 46)

    meta = r["_meta_colchon"]
    if meta <= 0:
        print("  ⚠️  Aún no me dices tus gastos mensuales, así que")
        print("     todo el 20% va a CETES. Corre:")
        print("     python3 calculadora.py --gastos 8000  (con tu número)")
    else:
        avance = min(100.0, r["_cetes_despues"] / meta * 100)
        barra = "█" * int(avance // 5) + "░" * (20 - int(avance // 5))
        print(f"  Colchón: {barra} {avance:.0f}%")
        print(f"  {pesos(r['_cetes_despues'])} de {pesos(meta)}")
        if avance >= 100:
            print("  ✅ ¡Colchón completo! Ya puedes ir a ETFs.")
    print("=" * 46)
    print()


def guardar(r: dict, notas: str = "") -> None:
    asegurar_csv()
    r = dict(r)
    r["notas"] = notas
    with CSV_PATH.open("a", newline="", encoding="utf-8") as f:
        csv.writer(f).writerow([r[c] for c in COLUMNAS])
    print(f"💾 Guardado en {CSV_PATH.name}")


def resumen(cfg: dict) -> None:
    t = totales()
    gastos = num(cfg.get("gastos_mensuales", 0))
    meta = gastos * MESES_COLCHON
    total_inv = t["a_cetes"] + t["a_etf"] + t["a_cripto"]

    print()
    print("=" * 46)
    print("   📊  ¿CÓMO VAMOS?")
    print("=" * 46)
    print(f"  Registros en el CSV:    {t['filas']}")
    print(f"  Total que te ha entrado: {pesos(t['ingreso_bruto'])}")
    print(f"  Pa' vivir:              {pesos(t['vivir'])}")
    print(f"  Pa' Desaliens:          {pesos(t['desaliens'])}")
    print(f"  Pa' tu casa/mamá:       {pesos(t['aporte_casa'])}")
    print(f"  Apartado SAT:           {pesos(t['apartado_sat'])}")
    print("-" * 46)
    print(f"  CETES (colchón):        {pesos(t['a_cetes'])}")
    if meta > 0:
        avance = min(100.0, t["a_cetes"] / meta * 100)
        print(f"     Meta {pesos(meta)} → {avance:.0f}% completo")
        if avance < 100:
            print(f"     Te faltan {pesos(meta - t['a_cetes'])}")
    else:
        print("     (Define tu meta con --gastos)")
    print(f"  ETF S&P 500:            {pesos(t['a_etf'])}")
    pct_cripto = (t["a_cripto"] / total_inv * 100) if total_inv else 0
    print(f"  BTC/ETH:                {pesos(t['a_cripto'])}  ({pct_cripto:.1f}% del total)")
    print(f"  TOTAL INVERTIDO:        {pesos(total_inv)}")
    print("=" * 46)
    print("  Ojo: esto es lo que has METIDO, no lo que vale hoy.")
    print("  Revisa tus apps para ver intereses y subidas/bajadas.")
    print()


def preguntar_numero(texto: str) -> float:
    while True:
        r = input(texto).strip()
        try:
            v = num(r)
            if v < 0:
                raise ValueError
            return v
        except ValueError:
            print("   Pon solo el número, ej: 12500")


def _es_valor_de_flag(args: list, a: str) -> bool:
    i = args.index(a)
    return i > 0 and args[i - 1] in ("--gastos", "--casa")


def main(args: list) -> None:
    cfg = leer_config()

    if "--resumen" in args:
        resumen(cfg)
        return

    if "--gastos" in args:
        i = args.index("--gastos")
        if i + 1 >= len(args):
            print("Pon tus gastos, ej: python3 calculadora.py --gastos 8000")
            return
        cfg["gastos_mensuales"] = num(args[i + 1])
        guardar_config(cfg)
        print(f"✅ Gastos mensuales: {pesos(cfg['gastos_mensuales'])} → "
              f"meta de colchón: {pesos(cfg['gastos_mensuales'] * MESES_COLCHON)}")
        return

    if "--casa" in args:
        i = args.index("--casa")
        if i + 1 >= len(args):
            print("Pon la cantidad, ej: python3 calculadora.py --casa 1800")
            return
        cfg["aporte_casa"] = num(args[i + 1])
        guardar_config(cfg)
        print(f"✅ Cada quincena primero aparto {pesos(cfg['aporte_casa'])} pa' tu casa.")
        return

    if "--fijo" in args:
        i = args.index("--fijo")
        if i + 2 >= len(args):
            print("Ej: python3 calculadora.py --fijo gasolina 250")
            return
        bolsa = "fijos_desaliens" if "--desaliens" in args else "fijos_vivir"
        cfg.setdefault(bolsa, {})[args[i + 1]] = num(args[i + 2])
        guardar_config(cfg)
        donde = "Desaliens" if bolsa == "fijos_desaliens" else "Vivir"
        print(f"✅ Gasto fijo '{args[i + 1]}': {pesos(num(args[i + 2]))} por quincena (sale de {donde}).")
        return

    if "--quitar-fijo" in args:
        i = args.index("--quitar-fijo")
        nombre = args[i + 1] if i + 1 < len(args) else ""
        if any(cfg.get(b, {}).pop(nombre, None) is not None for b in ("fijos_vivir", "fijos_desaliens")):
            guardar_config(cfg)
            print(f"✅ Quité '{nombre}'. Esa lana ya queda libre pa' ti.")
        else:
            print(f"No encontré '{nombre}'. Tienes: {', '.join(list(cfg.get('fijos_vivir', {})) + list(cfg.get('fijos_desaliens', {}))) or 'ninguno'}")
        return

    numeros = [a for a in args if not a.startswith("--") and not _es_valor_de_flag(args, a)]
    interactivo = not numeros

    if interactivo:
        print("\n👽 Calculadora Desaliens 50/30/20\n")
        ingreso = preguntar_numero("¿Cuánto ganaste? $")
        factura = input("¿Esto lo facturaste / te lo pagaron con factura? (s/n): ").strip().lower().startswith("s")
        con_casa = True
        if cfg.get("aporte_casa"):
            con_casa = input(f"¿Es tu quincena? (aparto {pesos(num(cfg['aporte_casa']))} pa' tu casa) (s/n): ").strip().lower().startswith("s")
        if not cfg.get("gastos_mensuales"):
            g = preguntar_numero("¿Cuánto gastas al mes para vivir? (para tu meta de colchón) $")
            if g > 0:
                cfg["gastos_mensuales"] = g
                guardar_config(cfg)
    else:
        ingreso = num(numeros[0])
        factura = "--factura" in args
        con_casa = "--extra" not in args

    r = calcular(ingreso, factura, cfg, con_casa)
    imprimir(r)

    if "--guardar" in args:
        guardar(r)
    elif interactivo:
        if input("¿Lo guardo en inversiones.csv? (s/n): ").strip().lower().startswith("s"):
            notas = input("Nota (de dónde vino la lana, ej: 'show Zacatecas'): ").strip()
            guardar(r, notas)


if __name__ == "__main__":
    main(sys.argv[1:])
