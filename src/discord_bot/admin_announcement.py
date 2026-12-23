"""/announcement: run in the admin channel (DISCORD_ADMIN_CHANNEL_ID), it opens
a form for a message, which the bot then posts as itself in every results
channel, e.g. to announce downtime or a new feature.

The command only exists in the admin channel's server and only works in that
channel, so whoever can use commands there can announce.
"""

import logging
from typing import Any

import discord
from discord import app_commands

from src import announce
from src.discord_bot.channels import ResultsChannels

log = logging.getLogger(__name__)


async def add_announcement_command(
    tree: app_commands.CommandTree,
    admin_channel: discord.abc.GuildChannel | discord.Thread,
    channels: ResultsChannels,
) -> None:
    """Register /announcement with the admin channel's server."""

    async def announcement(interaction: discord.Interaction) -> None:
        if interaction.channel_id != admin_channel.id:
            await interaction.response.send_message(
                f"Run this in {admin_channel.mention}.", ephemeral=True
            )
        elif not channels:
            await interaction.response.send_message(
                "There are no results channels to post in.", ephemeral=True
            )
        else:
            await interaction.response.send_modal(AnnouncementForm(channels))

    command = app_commands.Command[Any, ..., None](
        name="announcement",
        description="Post a message as the bot in every results channel",
        callback=announcement,
    )
    # on_ready runs again after a reconnect, so it may already be there.
    tree.add_command(command, guild=admin_channel.guild, override=True)
    await tree.sync(guild=admin_channel.guild)


class AnnouncementForm(discord.ui.Modal):
    """Asks for the message (a command's own options can't have line breaks)
    and posts it once submitted."""

    def __init__(self, channels: ResultsChannels) -> None:
        super().__init__(title="Announcement")
        self.channels = channels
        self.message: discord.ui.TextInput[AnnouncementForm] = discord.ui.TextInput(
            style=discord.TextStyle.paragraph,
            max_length=announce.DISCORD_MAX_LENGTH,
        )
        self.add_item(
            discord.ui.Label(
                text="Message",
                description="Posted in every server's results channel."
                " Markdown works; mentions don't ping.",
                component=self.message,
            )
        )

    async def on_submit(self, interaction: discord.Interaction) -> None:
        # Posting everywhere can take longer than the 3s Discord waits.
        await interaction.response.defer(thinking=True)
        log.info("%s is posting an announcement", interaction.user)
        summary = await post_everywhere(self.channels, self.message.value)
        await interaction.followup.send(
            announce.truncate(f"{interaction.user.mention}'s announcement\n{summary}"),
            allowed_mentions=discord.AllowedMentions.none(),
        )


async def post_everywhere(channels: ResultsChannels, text: str) -> str:
    """Post `text` in every results channel; returns a summary of where it
    went and where it couldn't."""
    posted: list[str] = []
    failed: list[str] = []
    for channel in list(channels.values()):
        try:
            await channel.send(text, allowed_mentions=discord.AllowedMentions.none())
        except discord.HTTPException as e:
            log.warning(
                "Couldn't post an announcement in server %s: %s", channel.guild.id, e
            )
            failed.append(f"- {channel.guild.name}: {e}")
        else:
            posted.append(f"- {channel.guild.name}")
    lines: list[str] = []
    # Failures first, so they aren't what gets cut from a long summary.
    if failed:
        lines += ["**Couldn't post in**", *failed]
    if posted:
        lines += ["**Posted in**", *posted]
    return "\n".join(lines)
