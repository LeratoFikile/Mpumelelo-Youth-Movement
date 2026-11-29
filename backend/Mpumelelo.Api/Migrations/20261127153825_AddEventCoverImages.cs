using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Mpumelelo.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddEventCoverImages : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "CoverImage",
                table: "Events",
                newName: "CoverImageFileName");

            migrationBuilder.AddColumn<string>(
                name: "CoverImageContentType",
                table: "Events",
                type: "text",
                nullable: true);

            migrationBuilder.AddColumn<byte[]>(
                name: "CoverImageData",
                table: "Events",
                type: "bytea",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "CoverImageContentType",
                table: "Events");

            migrationBuilder.DropColumn(
                name: "CoverImageData",
                table: "Events");

            migrationBuilder.RenameColumn(
                name: "CoverImageFileName",
                table: "Events",
                newName: "CoverImage");
        }
    }
}
