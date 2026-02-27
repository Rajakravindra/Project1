const { useMemo, useRef, useState } = React;

function App() {
  const [imageSrc, setImageSrc] = useState("");
  const [gifUrl, setGifUrl] = useState("");
  const [frames, setFrames] = useState(18);
  const [delay, setDelay] = useState(80);
  const [quality, setQuality] = useState(10);
  const [isRendering, setIsRendering] = useState(false);
  const imageRef = useRef(null);

  const statusText = useMemo(() => {
    if (isRendering) return "Warping pixels… building your GIF";
    if (gifUrl) return "GIF ready. Download from the portal below.";
    return "Upload an image, tune animation controls, and convert.";
  }, [gifUrl, isRendering]);

  const onUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (gifUrl) {
        URL.revokeObjectURL(gifUrl);
        setGifUrl("");
      }
      setImageSrc(reader.result.toString());
    };
    reader.readAsDataURL(file);
  };

  const convertToGif = async () => {
    if (!imageRef.current || !window.GIF) return;

    const source = imageRef.current;
    const width = source.naturalWidth || 500;
    const height = source.naturalHeight || 500;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");

    setIsRendering(true);
    if (gifUrl) {
      URL.revokeObjectURL(gifUrl);
      setGifUrl("");
    }

    const gif = new GIF({
      workers: 2,
      quality,
      workerScript: "https://cdnjs.cloudflare.com/ajax/libs/gif.js/0.2.0/gif.worker.js",
      width,
      height,
    });

    for (let i = 0; i < frames; i += 1) {
      const progress = i / frames;
      const pulse = 1 + Math.sin(progress * Math.PI * 2) * 0.06;
      const rotation = Math.sin(progress * Math.PI * 2) * 0.05;

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = `hsl(${Math.floor(progress * 360)}, 70%, 8%)`;
      ctx.fillRect(0, 0, width, height);

      ctx.save();
      ctx.translate(width / 2, height / 2);
      ctx.rotate(rotation);
      ctx.scale(pulse, pulse);
      ctx.drawImage(source, -width / 2, -height / 2, width, height);
      ctx.restore();

      gif.addFrame(canvas, { copy: true, delay });
    }

    gif.on("finished", (blob) => {
      setGifUrl(URL.createObjectURL(blob));
      setIsRendering(false);
    });

    gif.render();
  };

  return (
    <main className="app-shell">
      <h1>Nebula Snap</h1>
      <p className="subtitle">Image → animated GIF converter with cosmic motion effects.</p>

      <div className="workspace">
        <section className="panel">
          <h3>1) Upload Image</h3>
          <div className="upload-box">
            {imageSrc ? (
              <img ref={imageRef} src={imageSrc} alt="Uploaded preview" />
            ) : (
              <div>
                <p>Drop your image into the converter portal.</p>
                <p>PNG, JPG, WebP supported by browser decoding.</p>
              </div>
            )}
          </div>
          <input type="file" accept="image/*" onChange={onUpload} />

          <div className="control">
            <label>
              Frames <span>{frames}</span>
            </label>
            <input type="range" min="8" max="40" value={frames} onChange={(e) => setFrames(Number(e.target.value))} />
          </div>

          <div className="control">
            <label>
              Delay (ms) <span>{delay}</span>
            </label>
            <input type="range" min="40" max="250" value={delay} onChange={(e) => setDelay(Number(e.target.value))} />
          </div>

          <div className="control">
            <label>
              Quality <span>{quality}</span>
            </label>
            <input type="range" min="1" max="20" value={quality} onChange={(e) => setQuality(Number(e.target.value))} />
          </div>

          <button disabled={!imageSrc || isRendering} onClick={convertToGif}>
            {isRendering ? "Converting..." : "Convert to GIF"}
          </button>
        </section>

        <section className="panel">
          <h3>2) Animated Output</h3>
          <div className="output-preview">
            {gifUrl ? <img src={gifUrl} alt="GIF output preview" /> : <p>{statusText}</p>}
          </div>
          {gifUrl && (
            <a className="download-link" href={gifUrl} download="nebula-snap.gif">
              Download GIF
            </a>
          )}
          {!gifUrl && <p>{statusText}</p>}
        </section>
      </div>
    </main>
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
