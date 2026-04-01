import nodemailer from "nodemailer";

export async function GET() {
  return Response.json({
    ok: true,
    message: "API route is alive",
    envCheck: {
      SMTP_HOST: !!process.env.SMTP_HOST,
      SMTP_PORT: !!process.env.SMTP_PORT,
      SMTP_SECURE: !!process.env.SMTP_SECURE,
      SMTP_USER: !!process.env.SMTP_USER,
      SMTP_PASS: !!process.env.SMTP_PASS,
      MAIL_TO: !!process.env.MAIL_TO,
      MAIL_FROM: !!process.env.MAIL_FROM,
    },
  });
}

export async function POST(request) {
  try {
    const body = await request.json();

    const {
      name = "",
      people = "",
      phone = "",
      category = "",
      message = "",
      agree = false,
      source = "IMWEB",
    } = body;

    if (!name || !people || !phone || !category || !agree) {
      return Response.json(
        {
          ok: false,
          step: "validation",
          message: "필수 항목이 누락되었습니다.",
          received: body,
        },
        { status: 400 }
      );
    }

    const submittedAt = new Date().toLocaleString("ko-KR", {
      timeZone: "Asia/Seoul",
    });

    const headers = [
      "접수일시",
      "이름",
      "참가인원",
      "연락처",
      "클래스",
      "문의내용",
      "개인정보동의",
      "유입경로",
    ];

    const row = [
      submittedAt,
      name,
      people,
      phone,
      category,
      (message || "").replace(/\r?\n/g, " / "),
      agree ? "동의" : "미동의",
      source,
    ];

    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT),
      secure: String(process.env.SMTP_SECURE) === "true",
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    await transporter.verify();

    await transporter.sendMail({
      from: process.env.MAIL_FROM,
      to: process.env.MAIL_TO,
      subject: `[AYAEOYEO 예약접수] ${name} / ${category}`,
      text: `
[예약 접수 알림]

[기본 정보]
접수일시: ${submittedAt}
이름: ${name}
참가인원: ${people}
연락처: ${phone}
클래스: ${category}
문의내용: ${message}
개인정보동의: ${agree ? "동의" : "미동의"}
유입경로: ${source}

[엑셀 헤더]
${headers.join("\t")}

[엑셀 데이터]
${row.join("\t")}
      `.trim(),
    });

    return Response.json({
      ok: true,
      step: "mail_sent",
      message: "정상 접수되었습니다.",
    });
  } catch (error) {
    console.error("API_ERROR_DETAIL:", error);

    return Response.json(
      {
        ok: false,
        step: "catch",
        message: error?.message || "알 수 없는 오류",
        code: error?.code || null,
        command: error?.command || null,
        response: error?.response || null,
      },
      { status: 500 }
    );
  }
}