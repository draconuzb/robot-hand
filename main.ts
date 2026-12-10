//  Hiwonder robot qo'li - micro:bit + Hiwonder micro:bit kengaytma platasi
//  MakeCode Python  (makecode.microbit.org -> Python oynasiga to'liq joylang)
//  Hech qanday extension qo'shish shart emas.
// 
//  Plata servolarni o'zining ichki protsessori orqali boshqaradi:
//    micro:bit P12 (TX) -> plata,  P8 (RX),  115200 baud
//    Har bir servoga alohida buyruq: 55 55 08 03 01 | vaqt (L, H) | port | impuls (L, H)
//    (Hiwonder'ning "Startbit" extension'idagi setPWMServo aynan shu buyruqni yuboradi;
//     plata harakatni berilgan vaqt ichida o'zi silliq bajaradi)
// 
//  Servo portlari (Hiwonder darsliklari bo'yicha):
//    1 = bosh barmoq, 2 = ko'rsatkich, 3 = o'rta, 4 = nomsiz, 5 = jimjiloq, 6 = bilak (aylanuvchi taglik)
// 
//  MUHIM: plataga DC adapter ulangan va plata kaliti ON holatida bo'lsin.
// 
//  Boshqaruv:
//    A tugma    -> keyingi qiliq (ekranda raqami chiqadi, 1..17)
//    B tugma    -> "Tosh-qaychi-qog'oz" o'yini
//    A+B        -> katta shou (hamma qiliqlar ketma-ket)
//    Silkitish  -> "Salom"
//    SERVO TEST -> A tugmani bosib turgan holda micro:bit'ni qayta yoqing (yoki RESET bosing).
//                  Portlar 1..8 navbat bilan qimirlaydi, ekranda port raqami chiqadi.
//                  Qaysi raqamda qaysi barmoq qimirlaganini yozib oling va PORT ro'yxatini to'g'rilang.
//  ===================== SOZLAMALAR =====================
//  Barmoq burchaklari (0..180). Standart qiymatlar Hiwonder darsligidan olingan.
//  Barmoq oxirigacha yopilmasa/ochilmasa - shu sonlarni 10-20 ga o'zgartiring.
//  Biror barmoq teskari harakat qilsa - uning OCHIQ va YOPIQ qiymatlarini almashtiring.
//          bosh  ko'rs  o'rta  nomsiz  jimjiloq
let OCHIQ = [50, 130, 130, 130, 130]
let YOPIQ = [130, 50, 50, 50, 50]
//  Har bir qism qaysi servo portga ulangan:  bosh, ko'rs, o'rta, nomsiz, jimjiloq, bilak
let PORT = [1, 2, 3, 4, 5, 6]
//  Bilak (pastdagi aylanuvchi taglik): to'liq aylanish 0..180 daraja
let BILAK_MIN = 0
let BILAK_MAX = 180
let BILAK_MARKAZ = 90
let PAKET_ORASI = 20
//  buyruqlar orasidagi pauza (ms) - plata har birini ulgurib qabul qilsin
let SAQLA = -1
//  "bilakni joyida qoldir" belgisi
let QILIQLAR_SONI = 17
//  ======================================================
let nishon = [90, 90, 90, 90, 90, 90]
//  servolar borishi kerak bo'lgan burchaklar
let yuborilgan = [-1, -1, -1, -1, -1, -1]
//  oxirgi yuborilgan burchaklar
let band = false
let qiliq = 0
function cheklash(qiymat: number, past: number, yuqori: number): number {
    if (qiymat < past) {
        return past
    }
    
    if (qiymat > yuqori) {
        return yuqori
    }
    
    return qiymat
}

//  Bitta servoga buyruq (Hiwonder setPWMServo bilan bir xil)
function paket_yubor(port: number, burchak: number, vaqt: number) {
    let a = cheklash(burchak, 0, 180)
    let impuls = 500 + Math.idiv(a * 2000, 180)
    //  0..180 daraja = 500..2500 mks
    let buf = control.createBuffer(10)
    buf[0] = 0x55
    buf[1] = 0x55
    buf[2] = 0x08
    //  uzunlik
    buf[3] = 0x03
    //  servo harakati buyrug'i
    buf[4] = 0x01
    //  1 ta servo
    buf[5] = vaqt & 0xFF
    buf[6] = vaqt >> 8 & 0xFF
    buf[7] = port
    buf[8] = impuls & 0xFF
    buf[9] = impuls >> 8 & 0xFF
    serial.writeBuffer(buf)
}

//  O'zgargan servolarni "vaqt" ms ichida nishon burchakka olib boradi
function harakat(vaqt: number) {
    for (let i = 0; i < 6; i++) {
        if (nishon[i] != yuborilgan[i]) {
            paket_yubor(PORT[i], nishon[i], vaqt)
            yuborilgan[i] = nishon[i]
            basic.pause(PAKET_ORASI)
        }
        
    }
    basic.pause(vaqt + 30)
}

//  Ochiqlik foizi (0 = yopiq, 100 = ochiq) -> burchak
function foiz_burchak(i: number, foiz: number): number {
    return YOPIQ[i] + Math.idiv((OCHIQ[i] - YOPIQ[i]) * foiz, 100)
}

//  Barmoqlar foizda (0..100), bilak darajada (yoki SAQLA)
function poza(f0: number, f1: number, f2: number, f3: number, f4: number, bilak: number, vaqt: number) {
    nishon[0] = foiz_burchak(0, f0)
    nishon[1] = foiz_burchak(1, f1)
    nishon[2] = foiz_burchak(2, f2)
    nishon[3] = foiz_burchak(3, f3)
    nishon[4] = foiz_burchak(4, f4)
    if (bilak != SAQLA) {
        nishon[5] = cheklash(bilak, BILAK_MIN, BILAK_MAX)
    }
    
    harakat(vaqt)
}

//  ---------- Oddiy imo-ishoralar ----------
function ochiq_kaft() {
    poza(100, 100, 100, 100, 100, SAQLA, 600)
}

function musht() {
    poza(0, 0, 0, 0, 0, SAQLA, 600)
}

function korsatkich() {
    poza(0, 100, 0, 0, 0, SAQLA, 600)
}

function galaba() {
    //  "V"
    poza(0, 100, 100, 0, 0, SAQLA, 600)
}

function ok_belgisi() {
    poza(35, 35, 100, 100, 100, SAQLA, 700)
}

function rok() {
    poza(0, 100, 0, 0, 100, SAQLA, 600)
}

function layk() {
    poza(100, 0, 0, 0, 0, SAQLA, 600)
}

function qongiroq() {
    //  "menga qo'ng'iroq qil"
    poza(100, 0, 0, 0, 100, SAQLA, 600)
}

//  ---------- Qiliqlar ----------
function barmoq_tolqini() {
    let i: number;
    ochiq_kaft()
    for (let j = 0; j < 5; j++) {
        //  jimjiloqdan bosh barmoqqa qarab yopiladi
        i = 4 - j
        nishon[i] = YOPIQ[i]
        harakat(250)
    }
    for (i = 0; i < 5; i++) {
        //  bosh barmoqdan jimjiloqqa qarab ochiladi
        nishon[i] = OCHIQ[i]
        harakat(250)
    }
}

function sanash() {
    musht()
    basic.pause(300)
    for (let n = 1; n < 6; n++) {
        basic.showNumber(n)
        if (n == 1) {
            poza(0, 100, 0, 0, 0, SAQLA, 400)
        } else if (n == 2) {
            poza(0, 100, 100, 0, 0, SAQLA, 400)
        } else if (n == 3) {
            poza(0, 100, 100, 100, 0, SAQLA, 400)
        } else if (n == 4) {
            poza(0, 100, 100, 100, 100, SAQLA, 400)
        } else {
            poza(100, 100, 100, 100, 100, SAQLA, 400)
        }
        
        basic.pause(400)
    }
}

function bilak_aylanishi() {
    //  pastdagi taglik to'liq aylanadi
    ochiq_kaft()
    poza(100, 100, 100, 100, 100, BILAK_MIN, 1000)
    basic.pause(200)
    poza(100, 100, 100, 100, 100, BILAK_MAX, 1800)
    basic.pause(200)
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 900)
}

function salom() {
    ochiq_kaft()
    for (let n = 0; n < 3; n++) {
        poza(100, 100, 100, 100, 100, 50, 350)
        poza(100, 100, 100, 100, 100, 130, 350)
    }
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 400)
}

function bu_yoqqa_kel() {
    //  ko'rsatkich barmoq bilan chaqirish
    poza(0, 100, 0, 0, 0, BILAK_MARKAZ, 500)
    for (let n = 0; n < 3; n++) {
        nishon[1] = foiz_burchak(1, 10)
        harakat(300)
        nishon[1] = OCHIQ[1]
        harakat(300)
    }
}

function yoq_yoq() {
    //  "yo'q-yo'q": barmoq tik, bilak chapga-o'ngga
    poza(0, 100, 0, 0, 0, BILAK_MARKAZ, 500)
    for (let n = 0; n < 3; n++) {
        poza(0, 100, 0, 0, 0, 60, 250)
        poza(0, 100, 0, 0, 0, 120, 250)
    }
    poza(0, 100, 0, 0, 0, BILAK_MARKAZ, 250)
}

function piano() {
    let i: number;
    //  barmoqlar "klavish bosadi", micro:bit nota chaladi
    ochiq_kaft()
    let tartib = [1, 2, 3, 4, 3, 2, 1, 1, 2, 3, 4, 4]
    let notalar = [262, 294, 330, 349, 330, 294, 262, 262, 294, 330, 349, 349]
    for (let k = 0; k < tartib.length; k++) {
        i = tartib[k]
        nishon[i] = foiz_burchak(i, 30)
        harakat(120)
        music.playTone(notalar[k], 120)
        nishon[i] = OCHIQ[i]
        harakat(120)
    }
}

function raqs() {
    for (let n = 0; n < 2; n++) {
        poza(0, 0, 0, 0, 0, 40, 400)
        poza(100, 100, 100, 100, 100, 140, 400)
        poza(0, 100, 100, 0, 0, 40, 400)
        poza(0, 100, 0, 0, 100, 140, 400)
    }
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 500)
}

function olib_qoyish() {
    //  narsani ushlab, burib, qo'yib yuborish
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 600)
    basic.pause(300)
    poza(15, 25, 25, 25, 25, SAQLA, 700)
    basic.pause(300)
    poza(15, 25, 25, 25, 25, 170, 1200)
    basic.pause(200)
    poza(100, 100, 100, 100, 100, SAQLA, 500)
    basic.pause(300)
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 1000)
}

function tosh_qaychi_qogoz() {
    musht()
    for (let k = 0; k < 3; k++) {
        basic.showNumber(3 - k)
        poza(0, 0, 0, 0, 0, 70, 250)
        poza(0, 0, 0, 0, 0, 110, 250)
    }
    poza(0, 0, 0, 0, 0, BILAK_MARKAZ, 200)
    let tanlov = randint(0, 2)
    if (tanlov == 0) {
        basic.showIcon(IconNames.SmallSquare)
        //  tosh
        musht()
    } else if (tanlov == 1) {
        basic.showIcon(IconNames.Scissors)
        //  qaychi
        galaba()
    } else {
        basic.showIcon(IconNames.Square)
        //  qog'oz
        ochiq_kaft()
    }
    
    basic.pause(1500)
}

function qiliq_bajar(n: number) {
    if (n == 1) {
        ochiq_kaft()
    } else if (n == 2) {
        musht()
    } else if (n == 3) {
        korsatkich()
    } else if (n == 4) {
        galaba()
    } else if (n == 5) {
        ok_belgisi()
    } else if (n == 6) {
        rok()
    } else if (n == 7) {
        layk()
    } else if (n == 8) {
        qongiroq()
    } else if (n == 9) {
        barmoq_tolqini()
    } else if (n == 10) {
        sanash()
    } else if (n == 11) {
        bilak_aylanishi()
    } else if (n == 12) {
        salom()
    } else if (n == 13) {
        bu_yoqqa_kel()
    } else if (n == 14) {
        yoq_yoq()
    } else if (n == 15) {
        piano()
    } else if (n == 16) {
        raqs()
    } else {
        olib_qoyish()
    }
    
}

function shou() {
    for (let n = 1; n < QILIQLAR_SONI + 1; n++) {
        basic.showIcon(IconNames.Happy)
        qiliq_bajar(n)
        basic.pause(500)
    }
    tosh_qaychi_qogoz()
    poza(100, 100, 100, 100, 100, BILAK_MARKAZ, 600)
}

//  ---------- Servo test (qaysi port qaysi barmoq ekanini aniqlash) ----------
function servo_test() {
    basic.showString("T")
    while (true) {
        for (let p = 1; p < 9; p++) {
            basic.showNumber(p)
            paket_yubor(p, 115, 400)
            basic.pause(600)
            paket_yubor(p, 65, 600)
            basic.pause(800)
            paket_yubor(p, 90, 400)
            basic.pause(800)
        }
    }
}

//  ---------- Tugmalar ----------
input.onButtonPressed(Button.A, function on_button_pressed_a() {
    
    if (band) {
        return
    }
    
    band = true
    qiliq = qiliq % QILIQLAR_SONI + 1
    basic.showNumber(qiliq)
    qiliq_bajar(qiliq)
    band = false
})
input.onButtonPressed(Button.B, function on_button_pressed_b() {
    
    if (band) {
        return
    }
    
    band = true
    tosh_qaychi_qogoz()
    band = false
})
input.onButtonPressed(Button.AB, function on_button_pressed_ab() {
    
    if (band) {
        return
    }
    
    band = true
    shou()
    basic.showIcon(IconNames.Yes)
    band = false
})
input.onGesture(Gesture.Shake, function on_gesture_shake() {
    
    if (band) {
        return
    }
    
    band = true
    basic.showIcon(IconNames.Heart)
    salom()
    basic.showIcon(IconNames.Yes)
    band = false
})
//  ---------- Ishga tushirish ----------
band = true
basic.showIcon(IconNames.Heart)
serial.redirect(SerialPin.P12, SerialPin.P8, BaudRate.BaudRate115200)
serial.setTxBufferSize(64)
basic.pause(2000)
//  plata protsessori yuklanib olishi uchun (Hiwonder ham 2 s kutadi)
if (input.buttonIsPressed(Button.A)) {
    servo_test()
}

//  A bosib turilgan bo'lsa - servo test rejimi
harakat(800)
//  hamma servo 90 daraja (Hiwonder'ning boshlang'ich holati)
for (let i = 0; i < 5; i++) {
    nishon[i] = OCHIQ[i]
}
nishon[5] = BILAK_MARKAZ
harakat(800)
//  ochiq kaft, bilak markazda
basic.showIcon(IconNames.Yes)
band = false
