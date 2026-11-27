using Microsoft.AspNetCore.Mvc;
using Mpumelelo.Api.Data;
using Mpumelelo.Api.DTOs;
using Mpumelelo.Api.Models;

namespace Mpumelelo.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ContactMessagesController : ControllerBase
{
    private readonly AppDbContext _context;

    public ContactMessagesController(AppDbContext context)
    {
        _context = context;
    }

    [HttpPost]
    public async Task<IActionResult> CreateContactMessage(
        ContactMessageRequest request)
    {
        var contactMessage = new ContactMessage
        {
            FullName = request.FullName.Trim(),
            Email = request.Email.Trim(),
            Subject = request.Subject.Trim(),
            Message = request.Message.Trim()
        };

        _context.ContactMessages.Add(contactMessage);
        await _context.SaveChangesAsync();

        return Created(
            $"/api/contactmessages/{contactMessage.Id}",
            new
            {
                message = "Your message has been submitted successfully.",
                id = contactMessage.Id
            }
        );
    }
}