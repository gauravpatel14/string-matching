const WIDTH = 595, HEIGHT = 842, MARGIN = 46, LINE = 19;
const encoder = new TextEncoder();

function makePdf(pages) {
  const parts = [];
  const offsets = [0];
  let length = 0;
  const append = value => {
    const bytes = typeof value === "string" ? encoder.encode(value) : value;
    parts.push(bytes);
    length += bytes.byteLength;
  };
  function object(id, body, stream) {
    offsets[id] = length;
    append(id + " 0 obj\n" + body);
    if (stream) {
      append("\nstream\n");
      append(stream);
      append("\nendstream");
    }
    append("\nendobj\n");
  }
  append("%PDF-1.4\n");
  object(1, "<< /Type /Catalog /Pages 2 0 R >>");
  object(2, "<< /Type /Pages /Count " + pages.length + " /Kids [" +
    pages.map((_,i) => (3 + 3 * i) + " 0 R").join(" ") + "] >>");
  pages.forEach((page,i) => {
    const id = 3 + 3 * i;
    const commands = encoder.encode("q\n595 0 0 842 0 0 cm\n/Im0 Do\nQ\n");
    object(id,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources " +
      "<< /XObject << /Im0 " + (id + 1) + " 0 R >> >> /Contents " + (id + 2) + " 0 R >>");
    object(id + 1,"<< /Type /XObject /Subtype /Image /Width " + page.width + " /Height " + page.height +
      " /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length " + page.bytes.byteLength + " >>",page.bytes);
    object(id + 2,"<< /Length " + commands.byteLength + " >>",commands);
  });
  const xref = length;
  append("xref\n0 " + offsets.length + "\n0000000000 65535 f \n");
  offsets.slice(1).forEach(offset => append(String(offset).padStart(10,"0") + " 00000 n \n"));
  append("trailer\n<< /Size " + offsets.length + " /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n");
  return new Blob(parts,{type:"application/pdf"});
}

export async function downloadPdf(title, text, screenshots) {
  const pages = [];
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH * 2;
  canvas.height = HEIGHT * 2;
  const context = canvas.getContext("2d");
  context.scale(2,2);
  let y;
  function startPage() {
    context.fillStyle = "#ffffff";
    context.fillRect(0,0,WIDTH,HEIGHT);
    context.fillStyle = "#245940";
    context.font = "bold 10px system-ui";
    context.fillText("STRING SEARCH LAB  /  CASE STUDY 70",MARGIN,53);
    context.fillStyle = "#242720";
    context.font = "bold 24px system-ui";
    context.fillText(title,MARGIN,90);
    context.font = "12px system-ui";
    y = 128;
  }
  async function finishPage() {
    context.fillStyle = "#626961";
    context.font = "10px system-ui";
    context.fillText("Page " + (pages.length + 1),MARGIN,HEIGHT - 28);
    const jpeg = await new Promise(resolve => canvas.toBlob(resolve,"image/jpeg",.9));
    if (!jpeg) throw Error("PDF page encoding failed");
    pages.push({width:canvas.width,height:canvas.height,bytes:await jpeg.arrayBuffer()});
  }

  startPage();
  for (const paragraph of text.replace(/\t/g,"    ").split(/\r?\n/)) {
    let line = "";
    for (const token of paragraph.match(/\s+|\S+/g) ?? []) {
      if (context.measureText(line + token).width > WIDTH - MARGIN * 2) {
        if (line) {
          if (y > HEIGHT - MARGIN - LINE) { await finishPage(); startPage(); }
          context.fillText(line,MARGIN,y);
          y += LINE;
        }
        line = "";
        for (const char of token) {
          if (context.measureText(line + char).width > WIDTH - MARGIN * 2) {
            if (y > HEIGHT - MARGIN - LINE) { await finishPage(); startPage(); }
            context.fillText(line,MARGIN,y);
            y += LINE;
            line = "";
          }
          line += char;
        }
      } else {
        line += token;
      }
    }
    if (y > HEIGHT - MARGIN - LINE) { await finishPage(); startPage(); }
    context.fillText(line,MARGIN,y);
    y += LINE;
  }
  await finishPage();
  for (const screenshot of screenshots) {
    const bitmap = await createImageBitmap(screenshot.file);
    try {
      startPage();
      context.fillText(screenshot.name,MARGIN,y,WIDTH - MARGIN * 2);
      const scale = Math.min((WIDTH - MARGIN * 2) / bitmap.width,(HEIGHT - MARGIN - y - 32) / bitmap.height);
      context.drawImage(bitmap,MARGIN,y + 20,bitmap.width * scale,bitmap.height * scale);
      await finishPage();
    } finally {
      bitmap.close();
    }
  }

  const url = URL.createObjectURL(makePdf(pages));
  const link = document.createElement("a");
  link.href = url;
  link.download = title.toLowerCase().replace(/[^a-z0-9]+/g,"-") + ".pdf";
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),60000);
}
