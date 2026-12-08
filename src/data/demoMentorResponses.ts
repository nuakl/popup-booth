import type { Language, MentorActionMode, MentorProposal } from '../types/game';

function findLineMatching(code: string, needle: string): number {
  const lines = code.split('\n');
  const idx = lines.findIndex((l) => l.includes(needle));
  return idx >= 0 ? idx + 1 : 1;
}

export function buildDemoMentorResponse(
  prompt: string,
  currentCode: string,
  lang: Language,
  mode: MentorActionMode
): MentorProposal {
  const lower = prompt.toLowerCase();

  if (mode === 'explain') {
    const lineJump = findLineMatching(currentCode, 'jumpForce');
    const lineSpeed = findLineMatching(currentCode, 'playerSpeed');
    return {
      explanation:
        lang === 'id'
          ? 'Kode ini mengatur fisika karakter, tema pulau, dan perilaku musuh. Nilai di dalam objek gameConfig langsung dibaca oleh Game Engine 60 kali setiap detik!'
          : 'This script controls character physics, island theme, and enemy behavior. The values inside gameConfig are read directly by the 60fps Game Engine!',
      variablesExplained: [
        lang === 'id'
          ? 'playerSpeed: menentukan kecepatan lari horizontal (px/frame).'
          : 'playerSpeed: sets horizontal running velocity (px/frame).',
        lang === 'id'
          ? 'jumpForce: menentukan dorongan ke atas saat melompat.'
          : 'jumpForce: sets upward impulse when jumping.',
        lang === 'id'
          ? 'gravity: menarik karakter kembali ke tanah setiap frame.'
          : 'gravity: pulls the character back down each frame.',
      ],
      logicExplained:
        lang === 'id'
          ? 'Setiap frame, fungsi onUpdate(player, world) dipanggil sehingga kamu bisa memodifikasi gerak karakter secara real-time.'
          : 'Every frame, onUpdate(player, world) runs so you can customize character movement in real time.',
      gameplayImpact:
        lang === 'id'
          ? 'Mengubah angka di sini langsung mengubah sensasi lompat, kecepatan, dan atmosfer pulau tanpa restart.'
          : 'Changing these numbers immediately transforms jump feel, speed, and island atmosphere without restarting.',
      proposedCode: null,
      highlightedLines: [lineSpeed, lineJump],
      tutorials: [
        {
          id: 'tut_exp_1',
          line: lineJump,
          title: lang === 'id' ? 'Variabel jumpForce' : 'The jumpForce Variable',
          message:
            lang === 'id'
              ? 'Perhatikan variabel jumpForce. Variabel ini menentukan seberapa tinggi karakter melompat. Coba ubah nilainya menjadi 18, lalu klik Apply & Jalankan Kode!'
              : 'Look at jumpForce. It controls how high your explorer jumps. Try setting it to 18 and click Apply & Run Code!',
          actionHint: lang === 'id' ? 'Ubah jumpForce ke 18' : 'Change jumpForce to 18',
        },
      ],
    };
  }

  if (mode === 'challenge') {
    const lineGrav = findLineMatching(currentCode, 'gravity');
    return {
      explanation:
        lang === 'id'
          ? 'Tantangan Coding iSTTS! Buat mode "Low-Gravity Moon Island" dengan menurunkan gravity menjadi 0.25 dan menaikkan jumpForce menjadi 16.'
          : 'iSTTS Coding Challenge! Create a "Low-Gravity Moon Island" by lowering gravity to 0.25 and raising jumpForce to 16.',
      variablesExplained: [
        'gravity: 0.25',
        'jumpForce: 16',
      ],
      logicExplained:
        lang === 'id'
          ? 'Gravitasi kecil membuat kecepatan jatuh melambat, sehingga lintasan lompatan melengkung lebih jauh.'
          : 'Lower gravity slows downward acceleration, creating floatier long-distance jumps.',
      gameplayImpact:
        lang === 'id'
          ? 'Karakter akan melayang ringan melewati pulau-pulau terapung!'
          : 'Your explorer will glide lightly across floating islands!',
      proposedCode: null,
      highlightedLines: [lineGrav],
      challengePrompt:
        lang === 'id'
          ? 'Tantangan: Ubah gravity ke 0.25 di editor dan tekan Apply!'
          : 'Challenge: Set gravity to 0.25 in the editor and click Apply!',
      tutorials: [
        {
          id: 'tut_chal_1',
          line: lineGrav,
          title: lang === 'id' ? 'Tantangan Gravitasi' : 'Gravity Challenge',
          message:
            lang === 'id'
              ? 'Edit baris gravity ini menjadi 0.25, lalu tekan Apply & Jalankan Kode untuk menyelesaikan tantangan!'
              : 'Edit this gravity line to 0.25, then click Apply & Run Code to beat the challenge!',
          actionHint: 'gravity: 0.25',
        },
      ],
    };
  }

  if (mode === 'teach_concept') {
    const lineHook = findLineMatching(currentCode, 'function onUpdate');
    return {
      explanation:
        lang === 'id'
          ? 'Konsep Pemrograman: Game Loop & Event Hooks! Game berjalan seperti film interaktif 60 frame per detik. Fungsi onUpdate() berjalan di setiap frame, sedangkan onJump() berjalan hanya saat event lompat terjadi.'
          : 'Programming Concept: Game Loop & Event Hooks! Games run at 60 frames per second. onUpdate() executes every frame, while onJump() fires only when a jump event occurs.',
      variablesExplained: [
        'onUpdate(player, world): Continuous loop',
        'onJump(player): Event-driven callback',
      ],
      logicExplained:
        lang === 'id'
          ? 'Di Informatika iSTTS, konsep Game Loop dan Event-Driven Programming menjadi fondasi untuk membangun game maupun aplikasi real-time.'
          : 'At iSTTS Informatics, Game Loops and Event-Driven Programming form the foundation for both games and real-time apps.',
      gameplayImpact:
        lang === 'id'
          ? 'Pemisahan loop dan event membuat kode rapi dan responsif.'
          : 'Separating loop updates and events keeps gameplay responsive and modular.',
      proposedCode: null,
      highlightedLines: [lineHook],
      tutorials: [
        {
          id: 'tut_concept_1',
          line: lineHook,
          title: lang === 'id' ? 'Fungsi Game Loop' : 'Game Loop Function',
          message:
            lang === 'id'
              ? 'Baris ini adalah fungsi onUpdate. Semua logika di dalamnya dijalankan 60 kali setiap detik!'
              : 'This is the onUpdate function. Everything inside it runs 60 times every second!',
          actionHint: lang === 'id' ? 'Amati parameter player & world' : 'Inspect player & world params',
        },
      ],
    };
  }

  // Pattern matching for natural language mutations (Fly, Snow, Sharks, Moving Platforms, No Enemies, Jump Higher)
  if (lower.includes('terbang') || lower.includes('fly')) {
    const updated = currentCode.replace(/canFly:\s*(true|false)/, 'canFly: true');
    const line = findLineMatching(updated, 'canFly');
    return {
      explanation:
        lang === 'id'
          ? 'Ide keren! Saya mengaktifkan properti boolean canFly menjadi true agar karaktermu menumbuhkan sayap penjelajah dan bisa terbang saat tombol Lompat ditahan.'
          : 'Awesome idea! I set the boolean property canFly to true so your hero grows explorer wings and soars while holding Jump.',
      variablesExplained: ['canFly: true (Boolean: true / false)'],
      logicExplained:
        lang === 'id'
          ? 'Engine mengecek kondisi `if (canFly && jumpPressed)` untuk memberi gaya angkat ke atas secara terus-menerus.'
          : 'The engine checks `if (canFly && jumpPressed)` to apply continuous upward lift.',
      gameplayImpact:
        lang === 'id'
          ? 'Tahan Spasi / tombol Jump di udara untuk terbang bebas melintasi pulau!'
          : 'Hold Space / Jump in mid-air to fly freely across the islands!',
      proposedCode: updated,
      highlightedLines: [line],
      tutorials: [
        {
          id: 'tut_fly_1',
          line,
          title: lang === 'id' ? 'Boolean Mode Terbang' : 'Flight Mode Boolean',
          message:
            lang === 'id'
              ? 'Variabel boolean canFly diubah dari false menjadi true. Nilai boolean hanya punya dua kondisi: benar (true) atau salah (false).'
              : 'The boolean variable canFly switched from false to true. Booleans hold true/false logic states.',
          actionHint: lang === 'id' ? 'Tekan Spasi untuk terbang!' : 'Hold Space to fly!',
        },
      ],
    };
  }

  if (lower.includes('salju') || lower.includes('snow') || lower.includes('dingin')) {
    const updated = currentCode.replace(/worldTheme:\s*"[^"]*"/, 'worldTheme: "snow"');
    const line = findLineMatching(updated, 'worldTheme');
    return {
      explanation:
        lang === 'id'
          ? 'Siap! Saya mengubah variabel string worldTheme menjadi "snow" untuk menyulap pantai tropis menjadi pulau bersalju.'
          : 'Ready! I changed the worldTheme string variable to "snow" to transform the tropical beach into a snowy island.',
      variablesExplained: ['worldTheme: "snow" (String literal)'],
      logicExplained:
        lang === 'id'
          ? 'Renderer membaca nilai string worldTheme untuk mengganti palet warna langit, lapisan salju di platform, dan partikel salju.'
          : 'The renderer reads worldTheme to swap sky gradients, snow caps on platforms, and falling snowflakes.',
      gameplayImpact:
        lang === 'id'
          ? 'Seluruh pulau kini berselimut salju putih yang sejuk!'
          : 'The entire island is now covered in crisp white snow!',
      proposedCode: updated,
      highlightedLines: [line],
      tutorials: [
        {
          id: 'tut_snow_1',
          line,
          title: lang === 'id' ? 'Variabel Tema String' : 'String Theme Variable',
          message:
            lang === 'id'
              ? 'Variabel worldTheme menggunakan tipe data String ("snow"). Kamu juga bisa mencoba "sunset" atau "tropical".'
              : 'worldTheme uses a String data type ("snow"). You can also try "sunset" or "tropical".',
          actionHint: 'worldTheme: "snow"',
        },
      ],
    };
  }

  if (lower.includes('hiu') || lower.includes('shark')) {
    const updated = currentCode.replace(/sharksInOcean:\s*(true|false)/, 'sharksInOcean: true');
    const line = findLineMatching(updated, 'sharksInOcean');
    return {
      explanation:
        lang === 'id'
          ? 'Mantap! Saya mengubah sharksInOcean menjadi true agar sirip hiu berpatroli di laut biru di bawah jembatan kayu.'
          : 'Great! I set sharksInOcean to true so sharks patrol the turquoise water beneath the wooden bridges.',
      variablesExplained: ['sharksInOcean: true'],
      logicExplained:
        lang === 'id'
          ? 'Saat bernilai true, sistem memunculkan entitas hiu dengan animasi gerak bolak-balik di koordinat permukaan laut.'
          : 'When true, the game loop spawns shark entities patrolling horizontally along the ocean surface.',
      gameplayImpact:
        lang === 'id'
          ? 'Laut menjadi lebih hidup dan menegangkan saat kamu melompati jembatan!'
          : 'The ocean becomes livelier and more thrilling as you leap across bridges!',
      proposedCode: updated,
      highlightedLines: [line],
      tutorials: [
        {
          id: 'tut_shark_1',
          line,
          title: lang === 'id' ? 'Spawn Entitas Hiu' : 'Shark Entity Spawn',
          message:
            lang === 'id'
              ? 'sharksInOcean mengaktifkan logika spawn hiu di air tanpa mengubah daratan utama.'
              : 'sharksInOcean toggles shark spawning in the water layer independently.',
          actionHint: 'sharksInOcean: true',
        },
      ],
    };
  }

  if (lower.includes('bergerak') || lower.includes('moving')) {
    const updated = currentCode
      .replace(/allPlatformsMoving:\s*(true|false)/, 'allPlatformsMoving: true')
      .replace(/movingPlatforms:\s*(true|false)/, 'movingPlatforms: true');
    const line = findLineMatching(updated, 'allPlatformsMoving');
    return {
      explanation:
        lang === 'id'
          ? 'Semua platform melayang kini bergerak! Saya mengaktifkan allPlatformsMoving: true agar jembatan dan batu ikut berosilasi.'
          : 'All floating platforms are now moving! I enabled allPlatformsMoving: true so bridges and islands oscillate smoothly.',
      variablesExplained: ['allPlatformsMoving: true', 'switches.movingPlatforms: true'],
      logicExplained:
        lang === 'id'
          ? 'Posisi platform dihitung memakai fungsi trigonometri Math.sin(time * speed) agar gerakannya halus bolak-balik.'
          : 'Platform coordinates use a trigonometric Math.sin(time * speed) wave for smooth back-and-forth motion.',
      gameplayImpact:
        lang === 'id'
          ? 'Tantangan melompat jadi lebih dinamis—perhatikan timing saat mendarat!'
          : 'Platforming becomes more dynamic—time your jumps carefully!',
      proposedCode: updated,
      highlightedLines: [line],
      tutorials: [
        {
          id: 'tut_mov_1',
          line,
          title: lang === 'id' ? 'Matematika Osilasi Platform' : 'Platform Oscillation Math',
          message:
            lang === 'id'
              ? 'Baris allPlatformsMoving memicu rumus gelombang sinus (Math.sin) pada setiap platform melayang.'
              : 'allPlatformsMoving triggers a sine-wave formula (Math.sin) on every floating platform.',
          actionHint: 'allPlatformsMoving: true',
        },
      ],
    };
  }

  if (lower.includes('hilangkan') || lower.includes('hapus musuh') || lower.includes('no enemy') || lower.includes('remove enemies')) {
    const updated = currentCode
      .replace(/enemyCount:\s*\d+/, 'enemyCount: 0')
      .replace(/enemySpawn:\s*(true|false)/, 'enemySpawn: false');
    const line = findLineMatching(updated, 'enemyCount');
    return {
      explanation:
        lang === 'id'
          ? 'Mode santai aktif! Saya mengubah enemyCount menjadi 0 dan enemySpawn menjadi false supaya semua kepiting, lebah, dan monster hutan hilang.'
          : 'Peaceful mode enabled! I set enemyCount to 0 and enemySpawn to false to clear all crabs, bees, and forest monsters.',
      variablesExplained: ['enemyCount: 0', 'switches.enemySpawn: false'],
      logicExplained:
        lang === 'id'
          ? 'Loop generator hanya membuat objek musuh sebanyak enemyCount ketika enemySpawn bernilai true.'
          : 'The spawner loop only instantiates enemy objects up to enemyCount when enemySpawn is true.',
      gameplayImpact:
        lang === 'id'
          ? 'Kamu bisa menjelajahi pantai dan air terjun dengan aman tanpa gangguan musuh.'
          : 'You can explore beaches and waterfalls peacefully without enemies.',
      proposedCode: updated,
      highlightedLines: [line],
      tutorials: [
        {
          id: 'tut_enemy_1',
          line,
          title: lang === 'id' ? 'Jumlah Musuh (Number)' : 'Enemy Count (Number)',
          message:
            lang === 'id'
              ? 'Mengatur enemyCount ke 0 membuat perulangan spawn berjalan 0 kali.'
              : 'Setting enemyCount to 0 causes the enemy spawn loop to run 0 times.',
          actionHint: 'enemyCount: 0',
        },
      ],
    };
  }

  // Default: Jump higher / super boost
  const updated = currentCode.replace(/jumpForce:\s*[\d.]+/, 'jumpForce: 18');
  const line = findLineMatching(updated, 'jumpForce');
  return {
    explanation:
      lang === 'id'
        ? 'Saya menaikkan variabel jumpForce menjadi 18 agar karaktermu bisa melompat jauh lebih tinggi ke tebing dan pulau atas!'
        : 'I raised jumpForce to 18 so your explorer can leap much higher onto cliffs and upper floating islands!',
    variablesExplained: ['jumpForce: 18 (Number)'],
    logicExplained:
      lang === 'id'
        ? 'Saat tombol lompat ditekan, kecepatan vertikal karakter (player.vy) langsung diset ke -jumpForce.'
        : 'When jump is pressed, vertical velocity (player.vy) is set immediately to -jumpForce.',
    gameplayImpact:
      lang === 'id'
        ? 'Lompatan menjadi 45% lebih tinggi—sangat berguna untuk meraih buah tropis di atas awan!'
        : 'Jumps reach 45% higher—great for grabbing high-altitude tropical fruit!',
    proposedCode: updated,
    highlightedLines: [line],
    tutorials: [
      {
        id: 'tut_jump_1',
        line,
        title: lang === 'id' ? 'Variabel jumpForce' : 'The jumpForce Variable',
        message:
          lang === 'id'
            ? 'Perhatikan baris jumpForce. Angka lebih besar berarti dorongan awal ke atas lebih kuat!'
            : 'Notice the jumpForce line. A higher number gives a stronger upward launch velocity!',
        actionHint: 'jumpForce: 18',
      },
    ],
  };
}
