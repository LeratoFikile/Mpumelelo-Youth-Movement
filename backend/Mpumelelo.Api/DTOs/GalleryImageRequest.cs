using System.ComponentModel.DataAnnotations;

namespace Mpumelelo.Api.DTOs;

public class GalleryImageRequest
{
    [Required]
    [StringLength(200, MinimumLength = 2)]
    public string Caption { get; set; } = string.Empty;

    public int? EventId { get; set; }
}