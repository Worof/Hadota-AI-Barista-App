/* His jokes, and the trick that goes with each one. Rules: one sentence (one recording each), about himself or the coffee, and never "you", so it is the same for a man and a woman.
   A new line here is written on the screen at once; it is heard after it is recorded (npm run voice:lines). */
const JOKES=[
["dance","الرقصة دي اسمها هز الكنكة"],
["laugh","مرة معلقة وقعت في الفنجان، فضلت صاحية لحد الفجر"],
["sneeze","آسف على العطسة، البن دخل في مناخيري"],
["proud","الشنب ده متربي على ريحة البن"],
["spin","لفّيت لفّة كاملة، والفناجين لسه مكانها"],
["laugh","مرة فنجان اتقلب، قالوله هنقرا مستقبلك"],
["dizzy","سبع فناجين بس، وبقيت شايف كل حاجة اتنين"],
["brows","حواجبي دي بتشتغل لوحدها"],
["faint","سمعت كلمة شاي، ووقعت من طولي"],
["moon","المشية دي اتعلمتها من نملة شايلة سكر"],
["laugh","مرة كنكة فارت، قالت محدش يستعجلني"],
["proud","أنا مش مغرور، ده الوش اللي طالع"],
["hop","نطّة كمان، والقهوة هتبقى كابتشينو"],
["brows","سر الخلطة محدش يعرفه غير شنبي"],
["dance","المزيكا عليا، والقهوة على النار"],
["dizzy","أنا مش بترعش، دي القهوة بتسلّم"],
["moon","ماشي لورا، يمكن ألاقي فنجان إمبارح"],
["faint","حد قال قهوة فورية، قلبي مش مستحمل"],
];
/* said at the right moment only */
const QUIPS={combo:["dizzy","كفاية زغزغة، القهوة هتتدلق"],woke:["hop","أنا صاحي أهو، كنت بريّح شنبي بس"],night:["yawn","الساعة دي النوم نفسه نام"],morning:["pour","الكلام ممنوع قبل أول فنجان"]};
