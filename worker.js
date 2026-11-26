export default {
  async fetch(request, env) {
    // بعد تفعيل GitHub Pages، استبدل "*" برابط موقعك مثل: "https://username.github.io"
    const ALLOWED_ORIGIN = "*";

    const corsHeaders = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response("Method Not Allowed", { status: 405, headers: corsHeaders });
    }

    try {
      const { imageBase64, treeInfo } = await request.json();

      if (!imageBase64) {
        return new Response(JSON.stringify({ error: "لم يتم إرفاق صورة" }), {
          status: 400,
          headers: { "Content-Type": "application/json", ...corsHeaders },
        });
      }

      const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${env.GEMINI_API_KEY}`;

      const prompt = `أنت خبير زراعي سوري متخصص في تقليم ورعاية أشجار الزيتون.
حلل صورة شجرة الزيتون المرفقة بناءً على المعطيات التالية: (${treeInfo || "زيتون سوري"}).
قدم خطة تقليم عملية ومبسطة ومباشرة للمزارع باللغة العربية وفق النقاط التالية:
1. التقييم العام لهيكل الشجرة وكثافتها.
2. الأغصان الواجب قصها فوراً (السرطانات القاعدية، الأفرع المائية العمودية، الأغصان اليابسة أو المصابة، والأغصان المتشابكة في قلب الشجرة).
3. طريقة فتح قلب الشجرة لدخول أشعة الشمس والهواء بما يناسب نظام الري المذكور.
4. نصيحة وقائية بعد التقليم (مثل الرش بأوكسي كلورور النحاس أو معجون التقليم).`;

      const payload = {
        contents: [
          {
            parts: [
              { text: prompt },
              {
                inline_data: {
                  mime_type: "image/jpeg",
                  data: imageBase64,
                },
              },
            ],
          },
        ],
      };

      const response = await fetch(geminiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error?.message || "خطأ من خدمة الذكاء الاصطناعي");
      }

      const replyText =
        data?.candidates?.[0]?.content?.parts?.[0]?.text ||
        "لم يتمكن المستشار من تحليل الصورة، يرجى إعادة التصوير بإضاءة أوضح.";

      return new Response(JSON.stringify({ advice: replyText }), {
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    } catch (error) {
      return new Response(JSON.stringify({ error: error.message }), {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      });
    }
  },
};