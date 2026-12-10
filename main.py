# Hiwonder robot qo'li - micro:bit + Hiwonder micro:bit kengaytma platasi
# MakeCode Python  (makecode.microbit.org -> Python oynasiga to'liq joylang)
# Hech qanday extension qo'shish shart emas.
#
# Plata servolarni o'zining ichki protsessori orqali boshqaradi:
#   micro:bit P12 (TX) -> plata,  P8 (RX),  115200 baud
#   Har bir servoga alohida buyruq: 55 55 08 03 01 | vaqt (L, H) | port | impuls (L, H)
#   (Hiwonder'ning "Startbit" extension'idagi setPWMServo aynan shu buyruqni yuboradi;
#    plata harakatni berilgan vaqt ichida o'zi silliq bajaradi)
#
# Servo portlari (Hiwonder darsliklari bo'yicha):
#   1 = bosh barmoq, 2 = ko'rsatkich, 3 = o'rta, 4 = nomsiz, 5 = jimjiloq, 6 = bilak (aylanuvchi taglik)
#
# MUHIM: plataga DC adapter ulangan va plata kaliti ON holatida bo'lsin.
#
# Boshqaruv:
#   A tugma    -> keyingi qiliq (ekranda raqami chiqadi, 1..17)
#   B tugma    -> "Tosh-qaychi-qog'oz" o'yini
#   A+B        -> katta shou (hamma qiliqlar ketma-ket)
#   Silkitish  -> "Salom"
#   SERVO TEST -> A tugmani bosib turgan holda micro:bit'ni qayta yoqing (yoki RESET bosing).
#                 Portlar 1..8 navbat bilan qimirlaydi, ekranda port raqami chiqadi.
#                 Qaysi raqamda qaysi barmoq qimirlaganini yozib oling va PORT ro'yxatini to'g'rilang.

# ===================== SOZLAMALAR =====================
# Barmoq burchaklari (0..180). Standart qiymatlar Hiwonder darsligidan olingan.
# Barmoq oxirigacha yopilmasa/ochilmasa - shu sonlarni 10-20 ga o'zgartiring.
# Biror barmoq teskari harakat qilsa - uning OCHIQ va YOPIQ qiymatlarini almashtiring.
#         bosh  ko'rs  o'rta  nomsiz  jimjiloq
OCHIQ = [50, 130, 130, 130, 130]
YOPIQ = [130, 50, 50, 50, 50]

# Har bir qism qaysi servo portga ulangan:  bosh, ko'rs, o'rta, nomsiz, jimjiloq, bilak
PORT = [1, 2, 3, 4, 5, 6]

# Bilak (pastdagi aylanuvchi taglik): to'liq aylanish 0..180 daraja
BILAK_MIN = 0
BILAK_MAX = 180
BILAK_MARKAZ = 90

PAKET_ORASI = 20     # buyruqlar orasidagi pauza (ms) - plata har birini ulgurib qabul qilsin
SAQLA = -1           # "bilakni joyida qoldir" belgisi
QILIQLAR_SONI = 17
# ======================================================

nishon = [90, 90, 90, 90, 90, 90]           # servolar borishi kerak bo'lgan burchaklar
yuborilgan = [-1, -1, -1, -1, -1, -1]       # oxirgi yuborilgan burchaklar
band = False
qiliq = 0

def cheklash(qiymat: number, past: number, yuqori: number):
    if qiymat < past:
        return past
    if qiymat > yuqori:
        return yuqori
    return qiymat

# Bitta servoga buyruq (Hiwonder setPWMServo bilan bir xil)
def paket_yubor(port: number, burchak: number, vaqt: number):
    a = cheklash(burchak, 0, 180)
    impuls = 500 + a * 2000 // 180      # 0..180 daraja = 500..2500 mks
    buf = bytearray(10)
    buf[0] = 0x55
    buf[1] = 0x55
    buf[2] = 0x08                       # uzunlik
    buf[3] = 0x03                       # servo harakati buyrug'i
    buf[4] = 0x01                       # 1 ta servo
    buf[5] = vaqt & 0xFF
    buf[6] = (vaqt >> 8) & 0xFF
    buf[7] = port
    buf[8] = impuls & 0xFF
    buf[9] = (impuls >> 8) & 0xFF
    serial.write_buffer(buf)

# O'zgargan servolarni "vaqt" ms ichida nishon burchakka olib boradi
def harakat(vaqt: number):
    for i in range(6):
        if nishon[i] != yuborilgan[i]:
            paket_yubor(PORT[i], nishon[i], vaqt)
            yuborilgan[i] = nishon[i]
            basic.pause(PAKET_ORASI)
    basic.pause(vaqt + 30)

# Ochiqlik foizi (0 = yopiq, 100 = ochiq) -> burchak
def foiz_burchak(i: number, foiz: number):
    return YOPIQ[i] + (OCHIQ[i] - YOPIQ[i]) * foiz // 100

# Barmoqlar foizda (0..100), bilak darajada (yoki SAQLA)
def poza(f0: number, f1: number, f2: number, f3: number, f4: number, bilak: number, vaqt: number):
    nishon[0] = foiz_burchak(0, f0)
    nishon[1] = foiz_burchak(1, f1)
    nishon[2] = foiz_burchak(2, f2)
    nishon[3] = foiz_burchak(3, f3)
    nishon[4] = foiz_burchak(4, f4)
    if bilak != SAQLA:
        nishon[5] = cheklash(bilak, BILAK_MIN, BILAK_MAX)
    harakat(vaqt)

# ---------- Oddiy imo-ishoralar ----------
def ochiq_kaft():
    poza(100, 100, 100, 100, 100, SAQLA, 600)

def musht():
    poza(0, 0, 0, 0, 0, SAQLA, 600)

def korsatkich():
    poza(0, 100, 0, 0, 0, SAQLA, 600)

def galaba():                      # "V"
    poza(0, 100, 100, 0, 0, SAQLA, 600)

def ok_belgisi():
    poza(35, 35, 100, 100, 100, SAQLA, 700)

def rok():
    poza(0, 100, 0, 0, 100, SAQLA, 600)

def layk():
    poza(100, 0, 0, 0, 0, SAQLA, 600)

def qongiroq():                    # "menga qo'ng'iroq qil"
    poza(100, 0, 0, 0, 100, SAQLA, 600)

# ---------- Qiliqlar ----------
def barmoq_tolqini():
    ochiq_kaft()
    for j in range(5):             # jimjiloqdan bosh barmoqqa qarab yopiladi
        i = 4 - j
        nishon[i] = YOPIQ[i]
        harakat(250)
    for i in range(5):             # bosh barmoqdan jimjiloqqa qarab ochiladi
        nishon[i] = OCHIQ[i]
        harakat(250)

def sanash():
    musht()
    basic.pause(300)
    for n in range(1, 6):
        basic.show_number(n)
        if n == 1:
            poza(0, 100, 0, 0, 0, SAQLA, 400)
        elif n == 2:
            poza(0, 100, 100, 0, 0, SAQLA, 400)
        elif n == 3:
            poza(0, 100, 100, 100, 0, SAQLA, 400)
        elif n == 4:
            poza(0, 100, 100, 100, 100, SAQLA, 400)
        else:
            poza(100, 100, 100, 100, 100, SAQLA, 400)
        basic.pause(400)

def bilak_aylanishi():             # pastdagi taglik to'liq aylanadi
    ochiq_kaft()
    poza(100, 100, 100, 100, 100, BILAK_MIN, 1000)
    basic.pause(200)
    poza(100, 100, 100, 100, 100, BILAK_MAX, 1800)
    basic.pause(200)
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 900)

def salom():
    ochiq_kaft()
    for n in range(3):
        poza(100, 100, 100, 100, 100, 50, 350)
        poza(100, 100, 100, 100, 100, 130, 350)
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 400)

def bu_yoqqa_kel():                # ko'rsatkich barmoq bilan chaqirish
    poza(0, 100, 0, 0, 0, BILAK_MARKAZ, 500)
    for n in range(3):
        nishon[1] = foiz_burchak(1, 10)
        harakat(300)
        nishon[1] = OCHIQ[1]
        harakat(300)

def yoq_yoq():                     # "yo'q-yo'q": barmoq tik, bilak chapga-o'ngga
    poza(0, 100, 0, 0, 0, BILAK_MARKAZ, 500)
    for n in range(3):
        poza(0, 100, 0, 0, 0, 60, 250)
        poza(0, 100, 0, 0, 0, 120, 250)
    poza(0, 100, 0, 0, 0, BILAK_MARKAZ, 250)

def piano():                       # barmoqlar "klavish bosadi", micro:bit nota chaladi
    ochiq_kaft()
    tartib = [1, 2, 3, 4, 3, 2, 1, 1, 2, 3, 4, 4]
    notalar = [262, 294, 330, 349, 330, 294, 262, 262, 294, 330, 349, 349]
    for k in range(len(tartib)):
        i = tartib[k]
        nishon[i] = foiz_burchak(i, 30)
        harakat(120)
        music.play_tone(notalar[k], 120)
        nishon[i] = OCHIQ[i]
        harakat(120)

def raqs():
    for n in range(2):
        poza(0, 0, 0, 0, 0, 40, 400)
        poza(100, 100, 100, 100, 100, 140, 400)
        poza(0, 100, 100, 0, 0, 40, 400)
        poza(0, 100, 0, 0, 100, 140, 400)
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 500)

def olib_qoyish():                 # narsani ushlab, burib, qo'yib yuborish
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 600)
    basic.pause(300)
    poza(15, 25, 25, 25, 25, SAQLA, 700)
    basic.pause(300)
    poza(15, 25, 25, 25, 25, 170, 1200)
    basic.pause(200)
    poza(100, 100, 100, 100, 100, SAQLA, 500)
    basic.pause(300)
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 1000)

def tosh_qaychi_qogoz():
    musht()
    for k in range(3):
        basic.show_number(3 - k)
        poza(0, 0, 0, 0, 0, 70, 250)
        poza(0, 0, 0, 0, 0, 110, 250)
    poza(0, 0, 0, 0, 0, BILAK_MARKAZ, 200)
    tanlov = randint(0, 2)
    if tanlov == 0:
        basic.show_icon(IconNames.SMALL_SQUARE)   # tosh
        musht()
    elif tanlov == 1:
        basic.show_icon(IconNames.SCISSORS)       # qaychi
        galaba()
    else:
        basic.show_icon(IconNames.SQUARE)         # qog'oz
        ochiq_kaft()
    basic.pause(1500)

def qiliq_bajar(n: number):
    if n == 1:
        ochiq_kaft()
    elif n == 2:
        musht()
    elif n == 3:
        korsatkich()
    elif n == 4:
        galaba()
    elif n == 5:
        ok_belgisi()
    elif n == 6:
        rok()
    elif n == 7:
        layk()
    elif n == 8:
        qongiroq()
    elif n == 9:
        barmoq_tolqini()
    elif n == 10:
        sanash()
    elif n == 11:
        bilak_aylanishi()
    elif n == 12:
        salom()
    elif n == 13:
        bu_yoqqa_kel()
    elif n == 14:
        yoq_yoq()
    elif n == 15:
        piano()
    elif n == 16:
        raqs()
    else:
        olib_qoyish()

def shou():
    for n in range(1, QILIQLAR_SONI + 1):
        basic.show_icon(IconNames.HAPPY)
        qiliq_bajar(n)
        basic.pause(500)
    tosh_qaychi_qogoz()
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 600)

# ---------- Servo test (qaysi port qaysi barmoq ekanini aniqlash) ----------
def servo_test():
    basic.show_string("T")
    while True:
        for p in range(1, 9):
            basic.show_number(p)
            paket_yubor(p, 115, 400)
            basic.pause(600)
            paket_yubor(p, 65, 600)
            basic.pause(800)
            paket_yubor(p, 90, 400)
            basic.pause(800)

# ---------- Tugmalar ----------
def on_button_pressed_a():
    global band, qiliq
    if band:
        return
    band = True
    qiliq = qiliq % QILIQLAR_SONI + 1
    basic.show_number(qiliq)
    qiliq_bajar(qiliq)
    band = False
input.on_button_pressed(Button.A, on_button_pressed_a)

def on_button_pressed_b():
    global band
    if band:
        return
    band = True
    tosh_qaychi_qogoz()
    band = False
input.on_button_pressed(Button.B, on_button_pressed_b)

def on_button_pressed_ab():
    global band
    if band:
        return
    band = True
    shou()
    basic.show_icon(IconNames.YES)
    band = False
input.on_button_pressed(Button.AB, on_button_pressed_ab)

def on_gesture_shake():
    global band
    if band:
        return
    band = True
    basic.show_icon(IconNames.HEART)
    salom()
    basic.show_icon(IconNames.YES)
    band = False
input.on_gesture(Gesture.SHAKE, on_gesture_shake)

# ---------- Ishga tushirish ----------
band = True
basic.show_icon(IconNames.HEART)
serial.redirect(SerialPin.P12, SerialPin.P8, BaudRate.BAUD_RATE115200)
serial.set_tx_buffer_size(64)
basic.pause(2000)              # plata protsessori yuklanib olishi uchun (Hiwonder ham 2 s kutadi)
if input.button_is_pressed(Button.A):
    servo_test()               # A bosib turilgan bo'lsa - servo test rejimi
harakat(800)                   # hamma servo 90 daraja (Hiwonder'ning boshlang'ich holati)
for i in range(5):
    nishon[i] = OCHIQ[i]
nishon[5] = BILAK_MARKAZ
harakat(800)                   # ochiq kaft, bilak markazda
basic.show_icon(IconNames.YES)
band = False
