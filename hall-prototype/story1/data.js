// story1/data.js
// كل الكلام والأرقام بتاعة المشهد الأول هنا. عدّل من الملف ده بس، من غير ما تلمس المنطق.
// الحوار هنا هو حوار القصة بالحرف. مفيش أي سطر من عندنا.

export const SCENE1 = {
    id: 'scene1',

    names: {
        william: 'ويليام',
        arthur: 'آرثر',
        salem: 'سالم',
    },

    // الحاجات اللي اللاعب يقدر يبص عليها في الأوضة. x بالبكسل جوه الأوضة (عرض الأوضة في tuning).
    // البصة بتطلع اسم الحاجة بس، مش كلام قصة.
    // start: true يعني الحاجة اللي بتخلي ويليام يدخل لما اللاعب يبص عليها.
    props: [
        { id: 'bed', kind: 'bed', x: 60, label: 'السرير' },
        { id: 'poster', kind: 'poster', x: 150, label: 'البوستر' },
        { id: 'window', kind: 'window', x: 240, label: 'الشباك' },
        { id: 'tv', kind: 'tv', x: 340, label: 'التليفزيون', chip: true },
        { id: 'shelf', kind: 'shelf', x: 450, label: 'الرف', chip: true, high: true },
        { id: 'plant', kind: 'plant', x: 560, label: 'الزرعة' },
        { id: 'sink', kind: 'sink', x: 670, label: 'الحوض' },
        { id: 'fridge', kind: 'fridge', x: 770, label: 'التلاجة', chip: true },
        { id: 'guitar', kind: 'guitar', x: 880, label: 'الجيتار' },
        { id: 'pc', kind: 'desk', x: 1030, label: 'الكمبيوتر', start: true },
    ],

    lines: {
        // حوار القصة بالحرف، بالترتيب
        talk: [
            { who: 'william', text: 'انت لسه قاعد تلعب يا بني؟' },
            { who: 'arthur', text: 'انا بشتغل اهو' },
            { who: 'william', text: 'هو انت مسمي ده شغل' },
            { who: 'arthur', text: 'انت مش مصدقني ليه' },
            { who: 'william', text: 'انا فقدت الامل فيك' },
            { who: 'arthur', text: 'بابا خلاص مش عايز صداع، اطلع بره' },
        ],
        // مشهد الكشف من غير كلام: سالم فوق ويليام، وآرثر بيكمل ناحية الباب
        reveal: [],
    },

    // تعليم أول المشهد: بيتكلم بس وقت الاستكشاف
    startHints: [
        {
            id: 'walk', text: 'امشي بـ ◀ و ▶', target: 'right',
            done: function (state) { return state.input.right || state.input.left; },
            maxSeconds: 6,
        },
        {
            id: 'look', text: 'قرّب من أي حاجة في الأوضة ودوس على الشاشة تبص عليها',
            target: null,
            done: function (state) { return state.inspected >= 1; },
            maxSeconds: 12,
        },
        {
            id: 'back', text: 'لما تخلص لف، ارجع للكمبيوتر', target: null, seconds: 6,
        },
    ],

    // تعليم المطاردة: بيظهر وسط المطاردة نفسها، خطوة خطوة
    tutorial: [
        {
            id: 'run', text: 'دوس ▶ عشان تجري بعيد عن سالم', target: 'right',
            done: function (state) { return state.input.right; },
            maxSeconds: 4,
        },
        {
            id: 'back', text: 'ودوس ◀ ترجع لورا، مش لازم تجري في اتجاه واحد', target: 'left',
            done: function (state) { return state.input.left; },
            maxSeconds: 4,
        },
        {
            id: 'dodge', text: 'سالم أسرع منك، غيّر اتجاهك فجأة لما يقرب', target: null,
            done: function (state) { return state.turns >= 3; },
            maxSeconds: 6,
            hold: 1.0,
        },
        {
            id: 'noweapon', text: 'مفيش سلاح دلوقتي، خليك بعيد على قد ما تقدر', target: null,
            seconds: 1.5,
        },
    ],

    tuning: {
        // مقاس شاشة الرسم الصغيرة (بيكسل). 384x216 بتدي تفاصيل أكتر من 320x180
        pixelWidth: 384,
        pixelHeight: 170,
        worldWidth: 1280,     // عرض الأوضة كلها بالبيكسل. الكاميرا بتمشي مع آرثر

        hp: 4,                // عدد الضربات اللي آرثر يستحملها. خليها 1 لو عايزه يقع من أول ضربة
        knocks: 3,            // عدد الخبطات على الباب
        knockGap: 0.5,        // الثانية بين كل خبطة والتانية
        pauseAfterLeave: 1.2, // الثانية بين ما ويليام يمشي والخبط
        doorTime: 0.6,        // ثواني الباب وهو بيفتح
        doorX: 1200,          // مكان الباب في الأوضة
        talkX: 1030,          // المكان اللي ويليام بيقف فيه جنب آرثر
        walkSpeed: 58,        // سرعة المشي، بكسل في الثانية
        runSpeed: 92,         // سرعة جري آرثر. أسرع من سالم، فالخطر إنه يتحشر في الحيطة
        salemSpeed: 70,       // سرعة سالم
        hitRange: 16,         // المسافة اللي سالم يضرب منها
        jumpV: 210,           // قوة النطة (بيكسل/ثانية لفوق)
        gravity: 700,         // الجاذبية اللي بترجّعك للأرض
        jumpClear: 9,         // لو طالع فوق كده، سالم مش بيوصلك
        accel: 640,           // تسريع المشي: الوزن اللي بتحسه في أول خطوة
        decel: 900,           // الفرملة لما تسيب الاتجاه
        dashSpeed: 250,       // سرعة الاندفاعة
        dashTime: 0.2,        // مدة الاندفاعة بالثانية
        dashCd: 1.1,          // تاني بين كل اندفاعة
        hitPush: 46,          // قد إيه الضربة بتدفع سالم لورا
        hitCooldown: 0.7,     // تاني بين كل ضربة
        hurtCooldown: 2.2,    // ثواني آرثر ما بياخدش ضربة تانية بعد الضربة
        chaseMaxSeconds: 45,  // بعد كده سالم بيبدأ يسرّع عشان المطاردة تخلص زي القصة
        salemRage: 6,         // قد إيه سرعته بتزيد كل ثانية بعد السقف الزمني
        downTime: 1.4,        // ثواني سالم واقف فوق آرثر قبل ما حد يشيله
        fadeOut: 0.9,         // ثواني السواد آخر المشهد
        lookRange: 34,        // قد إيه لازم تقرب من الحاجة عشان تبص عليها
        revealBeat: 1.6,      // ثواني مشهد الكشف من غير كلام قبل المطاردة
        lookHold: 1.1,        // ثواني اسم الحاجة على الشاشة بعد ما تبص عليها
    },
};
