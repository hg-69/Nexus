const fs = require('fs');
const path = require('path');
const https = require('https');
const { OpenAI } = require('openai');

const apiKey = process.env.OPENAI_API_KEY;
if (!apiKey) {
  console.error('❌ Error: OPENAI_API_KEY environment variable not set');
  console.log('Set it with: $env:OPENAI_API_KEY="your-api-key" (PowerShell)');
  process.exit(1);
}

const client = new OpenAI({ apiKey });

const characters = [
  {
    name: 'Kalix',
    file: 'kalix.png',
    prompt: 'Ultra-realistic cyberpunk assassin woman, sleek dark tactical bodysuit with neon magenta accents, bioluminescent cyan eyes glowing intensely, dimensional rift effects swirling around her body, dark void energy, sci-fi futuristic aesthetic, cinematic lighting, professional game character art, portrait style, 4K ultra detailed, neon cyberpunk style'
  },
  {
    name: 'Theron',
    file: 'theron.png',
    prompt: 'Ultra-realistic heavyweight armored warrior, massive imposing humanoid figure in intricate golden-bronze power armor plating, glowing cyan energy core in chest, imposing menacing stance, war machine aesthetic, cybernetic enhancements, professional game character art, cinematic dramatic lighting, 4K ultra detailed, fantasy sci-fi fusion'
  },
  {
    name: 'Lyria',
    file: 'lyria.png',
    prompt: 'Ultra-realistic ethereal cosmic sorcerer woman, flowing neon green mystical robes with cyan energy patterns, glowing green magical aura surrounding her, holding ornate mystical staff with glowing orb, ethereal cosmic energy wisps, serene powerful expression, magical cinematic lighting, professional game character art, 4K ultra detailed, fantasy magical aesthetic'
  }
];

async function generateImage(character) {
  console.log(`\n⏳ Generating ${character.name}...`);
  try {
    const response = await client.images.generate({
      model: 'dall-e-3',
      prompt: character.prompt,
      n: 1,
      size: '1024x1024',
      quality: 'hd'
    });

    const imageUrl = response.data[0].url;
    console.log(`✅ Generated! URL: ${imageUrl}`);
    return imageUrl;
  } catch (error) {
    console.error(`❌ Error generating ${character.name}:`, error.message);
    return null;
  }
}

async function downloadImage(url, filename) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      const fileStream = fs.createWriteStream(filename);
      res.pipe(fileStream);
      fileStream.on('finish', () => {
        fileStream.close();
        console.log(`📥 Downloaded: ${filename}`);
        resolve();
      });
    }).on('error', reject);
  });
}

async function updateHtmlWithUrls(urls) {
  const htmlPath = path.join(__dirname, 'hamdi.html');
  let html = fs.readFileSync(htmlPath, 'utf8');

  const replacements = [
    { find: 'https://via.placeholder.com/400x600?text=Kalix', replace: urls.kalix },
    { find: 'https://via.placeholder.com/400x600?text=Theron', replace: urls.theron },
    { find: 'https://via.placeholder.com/400x600?text=Lyria', replace: urls.lyria }
  ];

  for (const { find, replace } of replacements) {
    html = html.replace(find, replace);
  }

  fs.writeFileSync(htmlPath, html);
  console.log('\n✅ Updated hamdi.html with image URLs');
}

async function main() {
  console.log('🎨 NEXUS Character Image Generator');
  console.log('===================================\n');

  const urls = {};
  let allSuccess = true;

  for (const character of characters) {
    const imageUrl = await generateImage(character);
    if (imageUrl) {
      urls[character.name.toLowerCase()] = imageUrl;
    } else {
      allSuccess = false;
    }
  }

  if (allSuccess && Object.keys(urls).length === 3) {
    await updateHtmlWithUrls(urls);
    console.log('\n🎉 All character images generated and HTML updated!');
    console.log('\nCharacter URLs:');
    console.log(`  Kalix:  ${urls.kalix}`);
    console.log(`  Theron: ${urls.theron}`);
    console.log(`  Lyria:  ${urls.lyria}`);
  } else {
    console.log('\n⚠️  Some images failed to generate. Check errors above.');
    if (Object.keys(urls).length > 0) {
      console.log('\nPartial URLs generated:');
      for (const [name, url] of Object.entries(urls)) {
        console.log(`  ${name}: ${url}`);
      }
    }
  }
}

main().catch(console.error);
