const fs = require("node:fs");
const path = require("node:path");
const { SlashCommandBuilder, ChannelType } = require("discord.js");
const {
  createAudioPlayer,
  createAudioResource,
  StreamType,
  AudioPlayerStatus,
  joinVoiceChannel,
  entersState,
} = require("@discordjs/voice");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("play-remote")
    .setDescription("コマンドとチャンネルを指定して再生")
    .addStringOption((option) =>
      option
        .setName("コマンド")
        .setDescription("再生したい曲のコマンドを入力")
        .setRequired(true)
    )
    .addChannelOption((option) =>
      option
        // optionの名前
        .setName("再生チャンネル")
        // optionの説明
        .setDescription("再生したいチャンネルを選択")
        // optionが必須かどうか
        .setRequired(true)
        // チャンネルのタイプをVCに指定
        .addChannelTypes(ChannelType.GuildVoice)
    ),

  async execute(interaction) {
    const voiceChannel = interaction.options.getChannel("再生チャンネル");
    if (!voiceChannel || voiceChannel.type !== ChannelType.GuildVoice) {
      await interaction.reply({
        content: "再生するボイスチャンネルを選択してください。",
        ephemeral: true,
      });
      return;
    }

    const select_info = interaction.options.getString("コマンド", true);
    const filePath = path.resolve(__dirname, "../../mp3file", `${select_info}.mp3`);
    if (!fs.existsSync(filePath)) {
      await interaction.reply({
        content: `${select_info}.mp3 が見つかりません。ファイル名を確認してください。`,
        ephemeral: true,
      });
      return;
    }

    let connection;
    try {
      connection = joinVoiceChannel({
        guildId: interaction.guildId,
        channelId: voiceChannel.id,
        adapterCreator: interaction.guild.voiceAdapterCreator,
        selfMute: false,
        selfDeaf: false,
      });
    } catch (error) {
      console.error(error);
      await interaction.reply({
        content: "ボイスチャンネルへの接続に失敗しました。",
        ephemeral: true,
      });
      return;
    }
    //await interaction.reply("参加しました！");
    await interaction.reply({ content: "再生するよ!", ephemeral: true });

    const player = createAudioPlayer();
    const resource = createAudioResource(filePath, {
      inputType: StreamType.Arbitrary,
      inlineVolume: true,
    });
    resource.volume.setVolume(0.1);
    connection.subscribe(player);
    player.play(resource);
    player.on(AudioPlayerStatus.Playing, () => {
      console.log("The audio player has started playing!");
    });
    try {
      await entersState(player, AudioPlayerStatus.Playing, 10 * 1000);
      await entersState(player, AudioPlayerStatus.Idle, 24 * 60 * 60 * 1000);
    } finally {
      // 再生が終了したら抜ける
      connection.destroy();
    }
  },
};
