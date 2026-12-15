using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Axpense.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddLeadFleetSize : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "FleetSize",
                table: "Leads",
                type: "nvarchar(20)",
                maxLength: 20,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "FleetSize",
                table: "Leads");
        }
    }
}
