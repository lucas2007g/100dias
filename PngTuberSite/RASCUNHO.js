// só pra não precisar subir toda hora no gemini no chat dele

<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>PNGTuber MVP</title>
  <style>
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 100%;
      height: 100%;
      background: transparent; /* Transparente para live */
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    #avatar {
      max-width: 80vw;
      max-height: 80vh;
      object-fit: contain;
      user-select: none;
      pointer-events: none;
      transform: translateY(0px);
      transition: transform 110ms cubic-bezier(0.22, 1, 0.36, 1);
      will-change: transform;
    }

    /* Estado falando: pulinho para cima */
    #avatar.talking {
      transform: translateY(-28px);
    }

    /* Botão discreto caso precise iniciar/liberar áudio manualmente */
    #start-btn {
      position: fixed;
      bottom: 12px;
      left: 12px;
      padding: 8px 14px;
      font-family: sans-serif;
      font-size: 13px;
      border: none;
      border-radius: 8px;
      background: rgba(0, 0, 0, 0.75);
      color: #fff;
      cursor: pointer;
      z-index: 10;
    }

    #start-btn.hidden {
      display: none;
    }
  </style>
</head>
<body>
  <button id="start-btn" type="button">Ativar microfone</button>
  <img id="avatar" src="idle.png" alt="Personagem PNGTuber" />

  <script>
    // === AJUSTES RÁPIDOS ===
    const CONFIG = {
      idleSrc: "idle.png",
      talkingSrc: "talking.png",
      volumeThreshold: 0.045, // Sensibilidade da voz (aumente se pegar ruído, diminua se falhar)
      holdMs: 120             // Tempo (ms) segurando "falando" para não piscar entre sílabas
    };

    const avatarEl = document.getElementById("avatar");
    const startBtn = document.getElementById("start-btn");

    let audioCtx = null;
    let analyser = null;
    let dataArray = null;
    let isTalking = false;
    let lastVoiceTime = 0;

    function setTalkingState(talking) {
      if (talking === isTalking) return;
      isTalking = talking;

      if (isTalking) {
        avatarEl.src = CONFIG.talkingSrc;
        avatarEl.classList.add("talking");
      } else {
        avatarEl.src = CONFIG.idleSrc;
        avatarEl.classList.remove("talking");
      }
    }

    function getRmsVolume(buffer) {
      let sumSquares = 0;
      for (let i = 0; i < buffer.length; i++) {
        // Converte byte [0..255] para [-1..1]
        const norm = (buffer[i] - 128) / 128;
        sumSquares += norm * norm;
      }
      return Math.sqrt(sumSquares / buffer.length);
    }

    function loop() {
      if (analyser && dataArray) {
        analyser.getByteTimeDomainData(dataArray);
        const volume = getRmsVolume(dataArray);
        const now = performance.now();

        if (volume >= CONFIG.volumeThreshold) {
          lastVoiceTime = now;
          setTalkingState(true);
        } else if (now - lastVoiceTime > CONFIG.holdMs) {
          setTalkingState(false);
        }
      }
      requestAnimationFrame(loop);
    }

    async function initMic() {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
          video: false
        });

        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        audioCtx = new AudioContextClass();
        if (audioCtx.state === "suspended") {
          await audioCtx.resume();
        }

        const source = audioCtx.createMediaStreamSource(stream);
        analyser = audioCtx.createAnalyser();
        analyser.fftSize = 512;
        dataArray = new Uint8Array(analyser.fftSize);

        source.connect(analyser);
        startBtn.classList.add("hidden");
        requestAnimationFrame(loop);
      } catch (err) {
        console.error("Erro ao acessar microfone:", err);
        startBtn.textContent = "Erro no mic (clique p/ tentar)";
      }
    }

    startBtn.addEventListener("click", initMic);
    window.addEventListener("DOMContentLoaded", () => {
      // Tenta iniciar automaticamente; se o navegador bloquear autoplay, o botão fica visível
      initMic();
    });
  </script>
</body>
</html>