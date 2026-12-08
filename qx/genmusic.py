"""中国风轻音乐合成：五声音阶 + 古琴式拨弦 + 水滴风铃 + 微弱空气声
- 无打击乐、无鼓点，安静、可循环
- 主旋律：古琴式（指数衰减 + 泛音），五声音阶
- 背景：长音 drone（模拟箫/埙的持续音，极轻）
- 细节：随机水滴（风铃，高频正弦 + 快衰减）
- 输出 120 秒，循环点无缝
"""
import numpy as np
import wave, struct

SR = 44100
DUR = 120.0
N = int(SR * DUR)

# ------ 五声音阶频率（D 宫调式，温暖） ------
# D4 E4 F#4 A4 B4 D5 E5 F#5 A5
SCALE = [293.66, 329.63, 369.99, 440.00, 493.88,
         587.33, 659.26, 739.99, 880.00, 987.77]

# 母音色：古琴拨弦（指数衰减，含几个泛音）
def pluck(freq, dur=2.2, amp=0.16, decay=2.8):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.exp(-decay * t / 2.4) * np.minimum(1, t * 400)
    # 基音 + 泛音（古琴特征：2、3、4 倍频渐弱）
    s = (np.sin(2 * np.pi * freq * t) * 1.0
         + np.sin(2 * np.pi * freq * 2 * t) * 0.28
         + np.sin(2 * np.pi * freq * 3 * t) * 0.12
         + np.sin(2 * np.pi * freq * 4 * t) * 0.05)
    # 轻微的噼啪（拨弦瞬间）
    click = np.sin(2 * np.pi * 1800 * t[:int(SR * 0.012)]) * np.exp(-t[:int(SR * 0.012)] * 900)
    out = s * env * amp
    out[:len(click)] += click * amp * 0.3
    return out

# 水滴风铃
def drop(freq, dur=1.4, amp=0.05):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.exp(-7 * t) * np.minimum(1, t * 900)
    s = (np.sin(2 * np.pi * freq * t)
         + np.sin(2 * np.pi * freq * 2.76 * t) * 0.3
         + np.sin(2 * np.pi * freq * 5.4 * t) * 0.12)
    return s * env * amp

# ------ 编曲（结构：安静、循环、不打断阅读） ------
rng = np.random.default_rng(20261207)
mix = np.zeros(N)

# 长音 drone：D4 与 A4 的细微呼吸（像埙/箫的持续弱音）
drone_t = np.linspace(0, DUR, N, endpoint=False)
breath = 0.5 + 0.5 * np.sin(2 * np.pi * 0.08 * drone_t)
drone = (np.sin(2 * np.pi * 293.66 * drone_t) * 0.045
         + np.sin(2 * np.pi * 440.00 * drone_t) * 0.03
         + np.sin(2 * np.pi * 587.33 * drone_t) * 0.018)
mix += drone * breath * 0.7

# 古琴主旋律：稀疏、留白（约每 3.4 秒一个音）
melody = [
    # (秒, 音阶索引, 音长, 力度)
    (1.0, 0, 2.6, 1.0), (4.4, 4, 2.4, 0.9), (7.2, 6, 2.2, 0.85),
    (10.2, 5, 2.6, 0.9), (13.0, 3, 2.4, 0.8), (16.2, 4, 3.0, 0.95),
    (19.4, 2, 2.4, 0.8), (22.4, 1, 2.2, 0.75), (25.8, 4, 2.8, 0.9),
    (28.7, 7, 2.2, 0.85), (31.6, 6, 2.4, 0.8), (34.8, 5, 2.6, 0.85),
    (38.0, 4, 3.2, 0.95), (41.4, 3, 2.2, 0.75), (44.4, 2, 2.4, 0.8),
    (47.6, 1, 2.6, 0.85), (50.8, 0, 3.0, 0.9), (54.0, 1, 2.2, 0.75),
    (57.0, 3, 2.6, 0.85), (60.2, 5, 2.4, 0.8), (63.4, 6, 3.4, 0.95),
    (67.0, 8, 2.0, 0.9), (69.4, 7, 2.4, 0.8), (72.4, 5, 2.6, 0.85),
    (75.6, 4, 3.0, 1.0), (78.9, 3, 2.2, 0.75), (81.8, 2, 2.4, 0.8),
    (85.0, 1, 2.6, 0.9), (88.2, 0, 3.4, 1.0), (91.8, 2, 2.2, 0.75),
    (94.8, 4, 2.6, 0.85), (97.8, 6, 2.2, 0.8), (100.8, 5, 2.4, 0.85),
    (103.9, 3, 2.6, 0.8), (107.0, 4, 3.6, 0.98),
]

for start, idx, dur, amp in melody:
    # 主音
    x = int(start * SR)
    note = pluck(SCALE[idx], dur, amp * 0.9)
    end = min(x + len(note), N)
    mix[x:end] += note[:end - x]
    # 高八度泛音点缀（同一音的高八度，轻）
    hi = pluck(SCALE[idx] * 2, dur * 0.8, amp * 0.12, decay=4.5)
    end2 = min(x + len(hi), N)
    mix[x:end2] += hi[:end2 - x]

# 水滴风铃：随机散落（避开主旋律密集处，共 14 滴）
drops = [3.0, 8.5, 15.0, 21.0, 29.5, 37.0, 43.0, 49.5, 58.0, 66.0, 74.0, 83.0, 93.0, 105.5]
dropfreqs = [1318.5, 1760.0, 1568.0, 2093.0, 1318.5, 1975.5, 1760.0, 1396.9, 2093.0, 1568.0, 1760.0, 1318.5, 2349.3, 2093.0]
for s, f in zip(drops, dropfreqs):
    x = int(s * SR)
    d = drop(f)
    end = min(x + len(d), N)
    mix[x:end] += d[:end - x]

# 结局弱化（最后 6 秒淡出，避免硬切；同时保证循环点起始一致）
fade_len = int(SR * 6)
fade = np.linspace(1, 0, fade_len)
mix[-fade_len:] *= fade
# 开头 0.5 秒淡入
fade_in_len = int(SR * 0.5)
mix[:fade_in_len] *= np.linspace(0, 1, fade_in_len)

# 归一化到 -16dBFS 左右（保护耳朵）
peak = np.max(np.abs(mix))
mix = mix / peak * 0.58

# 写 wav
pcm = (mix * 32767).astype(np.int16)
with wave.open('assets/poem-music.wav', 'w') as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(pcm.tobytes())
print(f'wav written: {N/SR:.1f}s, peak={peak:.3f}')