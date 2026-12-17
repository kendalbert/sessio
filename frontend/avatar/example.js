import { loadAvatar, AvatarPlayer, frames, defaults } from "./dist/lib/index.js";

const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

const image = new Image();
image.src = "./avatar-sheet.png";
await image.decode();

const avatar1 = loadAvatar(image);
const avatar2 = loadAvatar(image);

const player1 = new AvatarPlayer(avatar1, ctx);
const player2 = new AvatarPlayer(avatar2, ctx);

const anim = frames.decodeFrames(await (await fetch("./.load.example")).text());

player1.play(anim, {
    scale: 3,
    x: 200,
    y: 400,
    background: defaults.BACKGROUND,
});

player2.play(anim, {
    scale: 1,
    x: 200,
    y: 400,
    z_index: -100,
});
