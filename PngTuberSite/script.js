const CONFIG = {
    ps_parado:"parado.png",
    ps_falando:"falando.png",
    micSensi: 0.045,
    atrasoPs: 120
};

const botaoIniciar = document.getElementById("btnmic");
const Personagem = document.getElementById("personagem");

let audioCtx = null; // ambiente que possibilita microfone e site se comunicarem
let analyser = null; // verifica o volume do microfone toda hora
let dataArray = null; // traduz ondas sonoras pra números
let isTalking = false;
let lastVoiceTime = 0; // checkpoint para usar o atrasoPs

function estadoFalando(estado) {
    if (estado === isTalking) return;
    isTalking = estado

    if (isTalking) {
        Personagem.src = CONFIG.ps_falando; // troca a imagem
        Personagem.classList.add("falando"); // cria a classe para movimentar no CSS
    } 
    else {
        Personagem.src = CONFIG.ps_parado; // troca a imagem
        Personagem.classList.remove("falando"); // remove a classe do CSS, ai o boneco não dá o pulinho quando troca de imagem
    }
}

function MediaVolume(buffer) { // buffer são dados temporários não processados
    let somaQuadrados = 0;

    for (let i = 0; i < buffer.lenght; i++) { // descobri que precisa por ";" em vez de "," para separar cada um
        const norm = (buffer[1] - 128 / 128);
        somaQuadrados += norm * norm;
    }
    return Math.sqrt(somaQuadrados / buffer.lenght);
}

function loop() {
    if (analyser && dataArray) {
        analyser.getByteTimeDomainData(dataArray); // enviamos os dados do analyser em bytes para o dataArray
        const volume = MediaVolume(dataArray); // pegamos a média do volume
        const agora = performance.now();
        if (volume >= CONFIG.micSensi) {
            lastVoiceTime = agora;
            estadoFalando(true);
        }
        else if (agora - lastVoiceTime > CONFIG.atrasoPs) {
            estadoFalando(false);
        }
    }
    requestAnimationFrame(loop); // fazemos rodar em loop
}
