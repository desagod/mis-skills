# 💸 Finanzas Desaliens — Mi sistema de lana

> Para vivir de la música sin estrés y que el dinero trabaje mientras yo hago beats.
> Esto no es asesoría financiera profesional: es mi sistema para organizarme y aprender.

---

## 0. Antes de todo: las 3 reglas de oro

1. **Primero se paga la deuda cara.** Si tengo tarjeta de crédito con saldo pendiente o un préstamo con interés alto, eso va primero que invertir. Ninguna inversión normal le gana a un 60–80% anual de interés de tarjeta.
2. **Nunca invierto lana que voy a necesitar pronto.** Lo de la renta, la comida y el equipo de esta semana no se toca.
3. **Lo aburrido gana.** Meter poquito cada mes, sin falta, le gana a querer "pegarle" a algo de golpe.

---

## 1. La regla 50 / 30 / 20

Cada vez que me entra dinero (beats, shows, streams, colaboraciones, chamba extra), lo parto así:

| % | ¿Pa' qué? | Ejemplos |
|---|-----------|----------|
| **50%** | 🏠 **Vivir** | Renta, comida, transporte, celular, internet, salidas |
| **30%** | 👽 **Desaliens** | Equipo, plugins, estudio, mezcla/master, merch, publicidad, videos, viajes a shows |
| **20%** | 📈 **Invertir / guardar** | Colchón en CETES → ETFs S&P 500 → un poquito de BTC/ETH |

### 🏡 Lo de mi mamá va primero

Cada quincena le doy **$1,800 a mi mamá**. Eso sale **antes** de repartir, porque es un compromiso fijo:

| Cada quincena | |
|---|---|
| Me pagan | $5,500 |
| 🏡 Pa' mi mamá | −$1,800 |
| **Queda para repartir** | **$3,700** |
| 🏠 Vivir (50%) | $1,850 |
| 👽 Desaliens (30%) | $1,110 |
| 📈 Invertir (20%) | $740 → CETES |

**Gastos fijos que salen de mi 50% de Vivir ($1,850):**
- ⛽ Gasolina: $250
- 🦷 Dentista: $175
- 🎧 **Libre para mí: $1,425** cada quincena

Cuando termine con el dentista, esos $175 se me liberan (`python3 calculadora.py --quitar-fijo dentista`).

**Gastos fijos que salen de mi 30% de Desaliens ($1,110):**
- 🤖 Claude Pro: $174.50 por quincena ($349 al mes)
- 🎛️ **Libre para Desaliens: $935.50** cada quincena
- BeatStars se paga una vez al año: lo pago de la bolsa de Desaliens cuando se renueve.

Si me entra lana **extra** (un show, un beat vendido), ahí no se descuenta lo de mi mamá: se reparte completo con 50/30/20 (`python3 calculadora.py 2000 --extra`).

### ⚠️ Ajuste importante (que no traía el plan original): **el SAT va antes del 50/30/20**

Si facturo o me pagan con retención (shows con factura, regalías, plataformas), **primero aparto lo de impuestos** y lo que queda es lo que reparto.

- Como artista independiente lo más común es estar en **RESICO** (personas físicas), donde se paga más o menos **1% a 2.5%** de lo que facturas al mes.
- Mi regla simple: **aparto 3% de lo que facturo** en un lugar aparte (o lo que me diga mi contador). Si sobra, me lo regreso.
- Si todavía no estoy dado de alta en el SAT, vale la pena checarlo con un contador cuando los ingresos de la música empiecen a ser constantes.

La calculadora (`calculadora.py`) ya tiene esto: le dices si facturaste y te descuenta el apartado.

### Tip para ingresos de artista (que suben y bajan)

La música no paga igual cada mes. Por eso:
- Hago la cuenta **cada vez que entra lana**, no solo a fin de mes.
- Si un mes gané poquito y el 50% no me alcanza para vivir, uso el **colchón** — para eso existe. Y los meses buenos lo vuelvo a llenar.

---

## 2. Cuentas separadas = cero confusión

Lo más fácil para no mezclar la lana es tener **3 lugares distintos**:

1. **Cuenta para vivir** → mi cuenta de banco/tarjeta de débito normal.
2. **Cuenta Desaliens** → otra cuenta o "cajita/apartado" solo para el colectivo. Así sé exactamente cuánto hay para equipo y proyectos (y si lo compartimos con Yanny y la banda, todo queda claro).
3. **Inversiones** → CETES Directo + la casa de bolsa (GBM o Bursanet).

---

## 3. Mi orden de inversión (con el 20%)

Lo hago **en orden, como escalones**. No me salto al siguiente hasta completar el anterior.

### 🥇 Escalón 1 — Colchón de emergencia en CETES Directo

**¿Qué es CETES?** Le prestas dinero al gobierno de México y te lo regresa con intereses. Es de lo más seguro que hay en el país.

**¿Dónde?** En [cetesdirecto.com](https://www.cetesdirecto.com) — es del gobierno, no cobra comisiones y **puedes empezar con $100 pesos**.

**¿Cuánto es mi meta?** **3 meses de mis GASTOS** (no de lo que gano).
- Ejemplo: si para vivir necesito $8,000 al mes → meta = $24,000.
- La calculadora te saca la meta si le das tus gastos mensuales.

**Mejora al plan original:** dentro de CETES Directo hay dos opciones y conviene usar las dos:
- **BONDDIA** → es como una alcancía que da intereses diario y **puedes sacar tu lana al día siguiente hábil**. Ideal para la parte del colchón que necesito tener a la mano (por ejemplo el primer mes de gastos).
- **CETES a 28 días** → pagan un poquito más, pero tu dinero queda "atorado" 28 días. Activa la **reinversión automática** para que se renueven solos.

👉 Mientras el colchón no esté completo, **todo el 20% va a CETES**.

### 🥈 Escalón 2 — ETFs que siguen al S&P 500 (en GBM o Bursanet)

**¿Qué es el S&P 500?** Una lista de las 500 empresas más grandes de Estados Unidos. Cuando "compras el S&P 500" estás comprando un pedacito de las 500 de un jalón.

**¿Qué es un ETF?** Es como una canasta que ya trae adentro muchas acciones. Compras 1 canasta y ya tienes de todo. No tienes que escoger empresas.

**¿Cómo escojo uno?** (No te digo cuál comprar, pero sí qué revisar):
1. Que diga que **replica el S&P 500** (en su nombre o en su ficha).
2. **Comisión anual baja** (le dicen "expense ratio" o TER). Busca que sea de **0.10% o menos**.
3. Que sea de un emisor grande y conocido, con mucho volumen (que se compre y venda mucho).
4. Que tu app (GBM o Bursanet) te lo deje comprar. Hay versiones que cotizan en pesos en la Bolsa Mexicana y otras que están en el **SIC** (Sistema Internacional de Cotizaciones = acciones/ETFs extranjeros que puedes comprar desde México).

**Cosas que tienes que saber:**
- **Es a largo plazo (5+ años).** Va a haber meses en que baje. Es normal. No vendas por miedo.
- **El dólar también mueve el precio.** Si el peso se fortalece, puede verse que "perdiste" aunque el S&P haya subido, y al revés.
- **Impuestos:** cuando vendes con ganancia se paga ISR (generalmente 10% de la ganancia, tu casa de bolsa te da la constancia). Mientras no vendas, no pagas.
- **Comisiones:** revisa cuánto cobra tu app por cada compra. Si cobra por operación, conviene comprar 1 vez al mes en lugar de cada semana.
- Si el ETF cuesta más de lo que tienes, checa si tu app permite **comprar fracciones**. Si no, junta un par de meses y compras 1 título.

### 🥉 Escalón 3 — Cripto (BTC / ETH), máximo 5%

- **Solo cuando el colchón ya está completo.**
- **Máximo 5% de todo lo que tengo invertido.** Ejemplo: si tengo $50,000 invertidos en total → máximo $2,500 en cripto.
- Solo **Bitcoin (BTC) o Ethereum (ETH)**. Nada de monedas nuevas, "memecoins" o lo que esté de moda en TikTok.
- Usa un exchange regulado en México (que esté registrado ante la CNBV/Banxico) y activa **verificación en 2 pasos**.
- Mentalidad: **este 5% puede bajar 50% o más en un año.** Si eso me quita el sueño, le bajo.

### Resumen del orden

```
¿Tengo deuda cara?  ── sí ──▶  Pagarla primero
        │ no
        ▼
¿Colchón (3 meses de gastos) completo? ── no ──▶ 100% del 20% a CETES (BONDDIA / CETES 28d)
        │ sí
        ▼
95% del 20% → ETF S&P 500  +  hasta 5% → BTC/ETH (sin pasar del 5% del total invertido)
```

---

## 4. Cómo uso los archivos

| Archivo | ¿Para qué? |
|---------|-----------|
| `finanzas-desaliens.md` | Este archivo. Las reglas del juego. |
| `calculadora.py` | Le digo cuánto gané y me dice cuánto va a cada lado. Puede guardar en el CSV solito. |
| `inversiones.csv` | Mi registro. Cada vez que entra lana, una línea. |
| `plan-semanal.md` | 1 tarea chiquita por semana para aprender (con menos de $200). |

### La calculadora

```bash
python3 calculadora.py
```

Te pregunta:
1. ¿Cuánto ganaste?
2. ¿Facturaste? (para apartar lo del SAT)
3. ¿Cuánto gastas al mes para vivir? (para calcular tu meta de colchón, solo la primera vez)

Y te dice: "Mete tanto a vivir, tanto a Desaliens, tanto a CETES / ETF / cripto". Al final te pregunta si lo guarda en `inversiones.csv`.

Atajos:

```bash
python3 calculadora.py 15000              # cálculo rápido con $15,000
python3 calculadora.py 15000 --guardar    # calcula y guarda en el CSV
python3 calculadora.py --resumen          # cómo va el colchón, ETFs y cripto
```

---

## 5. El ritual del domingo (10 minutos)

Cada domingo le pego esto a Claude Code:

> Claude Code, actualiza mi inversiones.csv con lo de esta semana, dime cómo va mi colchón de CETES, cuánto llevo en ETFs y qué tarea tengo esta semana para aprender más.

Y una vez al mes:
- Entro a CETES Directo y a GBM/Bursanet y veo **cuánto vale todo hoy** (con intereses y subidas/bajadas). Lo apunto en las notas del CSV.
- Me pregunto: ¿el 50% me alcanzó para vivir? ¿El 30% de Desaliens se usó en algo que nos haga crecer?

---

## 6. Lo que NO hago

- ❌ No invierto en algo que no entiendo.
- ❌ No le hago caso a "inversiones" que prometen ganancias fijas altas o rápidas (eso es fraude, siempre).
- ❌ No pido prestado para invertir.
- ❌ No vendo mis ETFs porque bajaron una semana.
- ❌ No paso del 5% en cripto, aunque esté subiendo mucho.
- ❌ No le doy mis contraseñas ni códigos a nadie, aunque diga que es "del banco" o "de soporte".

---

## 7. Diciembre y el aguinaldo 🎁

Si me pagan por nómina, por ley me dan aguinaldo antes del **20 de diciembre** (mínimo 15 días de sueldo).

| | % del aguinaldo |
|---|---|
| 🎁 Regalos y fiestas | ~50% |
| 💰 Colchón en CETES | ~30% |
| 🎧 Gustos / Desaliens | ~20% |

- Los regalos **no** se pagan con tarjeta de crédito si no la puedo liquidar completa el siguiente mes.
- Antes de comprar me pongo un **tope** y lo respeto.
- Si una quincena meto menos a CETES por fiestas, no pasa nada: lo recupero con el aguinaldo o en enero. Lo importante es **no dejar de meter**, aunque sean $100.

---

## 8. Mi plan en números (la escalera) 🪜

**Fase 1 — Colchón (ahora → ~10–11 meses):** $740 cada quincena a CETES (BONDDIA / CETES 28 días con reinversión). Meta: $16,500. Con 30% del aguinaldo llega como 1 mes antes.

**Fase 2 — Crecer (cuando el colchón esté lleno):** los mismos $740 cada quincena ($1,480 al mes) se van a un ETF del S&P 500. No se vende, no se toca.

**La escalera:** cada vez que suba lo que gano (más shows, más beats, aumento), subo lo que invierto:

| Etapa | Invierto al mes |
|---|---|
| Años 1–2 | $1,480 |
| Años 3–5 | $2,500 |
| Año 6 en adelante | $4,000 |

Ejemplo con 8% anual (solo para practicar, **no es promesa**; en la vida real unos años se gana más, otros menos y otros se pierde):

| Años | Lo que metí | Podría tener |
|---|---|---|
| 5 | $125,520 | ~$150,000 |
| 10 | $365,520 | ~$517,000 |
| 20 | $845,520 | ~$1,880,000 |
| 30 | $1,325,520 | ~$4,900,000 |

Reglas: no sacar las ganancias, no vender por miedo, dejar que el tiempo haga su chamba.

---

## 9. Day trading: solo para practicar 🎮

Tengo instaladas las skills `/trader-*` en este proyecto. Mi regla:

- **Solo práctica / simulación.** Cero dinero real mientras lleno el colchón.
- **Nunca** conecto mi cuenta de bróker ni uso dinero del colchón o de mis ETFs.
- Si algún día pruebo con dinero real, sale **solo del 10% picante** y con límites puestos en `/trader-risk`.
- Lo que más me sirve para mi plan: `/trader-analyst` (entender si a una empresa le va bien) y `/trader-timemachine` (ver que la mayoría de las jugadas son casi un volado).
